const { withAppBuildGradle } = require('expo/config-plugins');

const start = '// AutoLog Android release credentials';
const end = '// End AutoLog Android release credentials';

const credentials = `${start}
def autologReleaseStore = System.getenv('AUTOLOG_RELEASE_STORE_FILE')
def autologReleaseStorePassword = System.getenv('AUTOLOG_RELEASE_STORE_PASSWORD')
def autologReleaseKeyPassword = System.getenv('AUTOLOG_RELEASE_KEY_PASSWORD')

gradle.taskGraph.whenReady { graph ->
    def releaseRequested = graph.allTasks.any { task ->
        task.project == project && task.name ==~ /(?i)(assemble|package|bundle|sign|validateSigning).*release.*/
    }
    if (releaseRequested && (!autologReleaseStore || !autologReleaseStorePassword ||
            !autologReleaseKeyPassword || !file(autologReleaseStore).isFile())) {
        throw new GradleException('AutoLog release signing requires the permanent keystore and both password variables.')
    }
}
${end}

`;

const signing = `        release {
            storeType 'JKS'
            keyAlias 'autolog'
            if (autologReleaseStore) storeFile file(autologReleaseStore)
            storePassword autologReleaseStorePassword
            keyPassword autologReleaseKeyPassword
        }
`;

const signingAnchor = /^(    signingConfigs \{\r?\n)(        debug \{\r?\n)/gm;
const androidAnchor = /^android \{\r?\n/gm;
const debugSigning = /^            signingConfig signingConfigs\.debug[ \t]*$/gm;
const releaseAnchor = /^(    buildTypes \{\r?\n        debug \{\r?\n            signingConfig signingConfigs\.debug\r?\n        \}\r?\n        release \{\r?\n)(?:            \/\/[^\r\n]*\r?\n)*(            signingConfig signingConfigs\.)debug(?=\r?\n)/gm;
const releaseSigning = '            signingConfig signingConfigs.release';

function requireSingle(source, pattern) {
  if ([...source.matchAll(pattern)].length !== 1) {
    throw new Error('Unsupported Android app Gradle template for AutoLog release signing.');
  }
}

function transformAppBuildGradle(source) {
  const newline = source.includes('\r\n') ? '\r\n' : '\n';
  const nativeLines = value => value.replace(/\n/g, newline);
  const credentialsBlock = nativeLines(credentials);
  const signingBlock = nativeLines(signing);

  if (source.includes(start) || source.includes(end)) {
    if (!source.includes(credentialsBlock) || !source.includes(signingBlock) ||
        source.split(releaseSigning).length !== 2) {
      throw new Error('Existing AutoLog release signing block is incomplete or modified.');
    }
    const original = source
      .replace(credentialsBlock, '')
      .replace(signingBlock, '')
      .replace(releaseSigning, '            signingConfig signingConfigs.debug');
    if (transformAppBuildGradle(original) !== source) {
      throw new Error('Existing AutoLog release signing block is not in the expected position.');
    }
    return source;
  }

  requireSingle(source, androidAnchor);
  requireSingle(source, signingAnchor);
  requireSingle(source, releaseAnchor);
  if ([...source.matchAll(debugSigning)].length !== 2 ||
      source.includes('autologReleaseStore') || source.includes(releaseSigning)) {
    throw new Error('Unexpected existing Android signing configuration.');
  }

  return source
    .replace(androidAnchor, match => credentialsBlock + match)
    .replace(signingAnchor, (_, header, debug) => header + signingBlock + debug)
    .replace(releaseAnchor, '$1$2release');
}

module.exports = function withAndroidReleaseSigning(config) {
  return withAppBuildGradle(config, mod => {
    if (mod.modResults.language !== 'groovy') {
      throw new Error('AutoLog release signing requires a Groovy app build.gradle.');
    }
    mod.modResults.contents = transformAppBuildGradle(mod.modResults.contents);
    return mod;
  });
};

module.exports.transformAppBuildGradle = transformAppBuildGradle;
