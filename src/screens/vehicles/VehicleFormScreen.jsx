
import { useEffect, useState } from 'react';

import {
  View,
  Text,
  TextInput,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Image,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';

import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import colors from '../../constants/colors';
import spacing from '../../constants/spacing';
import typography from '../../constants/typography';

import { useAuth } from '../../context/AuthContext';

import {
  createVehicle,
  updateVehicle,
  uploadVehicleImage,
} from '../../services/vehicleService';

import { supabase } from '../../services/supabase';
import CustomAlert from '../../components/common/CustomAlert';

const primaryFuelTypes = [
  'Бензин',
  'Дизел',
  'Хибрид',
  'Електрически',
];


const primaryFuelTranslationKeys = {
  'Бензин': 'petrol',
  'Дизел': 'diesel',
  'Хибрид': 'hybrid',
  'Електрически': 'electric',
};

const additionalFuelTypes = [
  { label: 'Няма', value: 'none' },
  { label: 'LPG - пропан-бутан', value: 'lpg' },
  { label: 'CNG - метан', value: 'cng' },
];

export default function VehicleFormScreen({ route, navigation }) {
  const { user } = useAuth();
  const { t } = useTranslation();

  const vehicle = route.params?.vehicle;
  const isEditing = Boolean(vehicle?.id);

  const [imageUri, setImageUri] = useState(null);
  const [imageBase64, setImageBase64] = useState(null);
  const [imageRemoved, setImageRemoved] = useState(false);
  const [imageLoading, setImageLoading] = useState(false);
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    brand: vehicle?.brand || '',
    model: vehicle?.model || '',
    year: vehicle?.year != null ? String(vehicle.year) : '',
    registrationNumber: vehicle?.registration_number || '',
    vin: vehicle?.vin || '',
    primaryFuel: vehicle?.primary_fuel || 'Бензин',
    additionalFuel: vehicle?.additional_fuel || 'none',
    engine: vehicle?.engine || '',
    mileage: vehicle?.mileage != null
      ? String(vehicle.mileage)
      : '',
  });

  const [errors, setErrors] = useState({});

  const [alert, setAlert] = useState({
    visible: false,
    title: '',
    message: '',
    type: 'info',
    confirmText: t('common.understood'),
    onConfirm: null,
  });

  useEffect(() => {
    let active = true;

    async function loadExistingImage() {
      if (!isEditing || !vehicle?.image_url) {
        setImageLoading(false);
        return;
      }

      try {
        setImageLoading(true);

        const { data, error } = await supabase.storage
          .from('vehicle-images')
          .createSignedUrl(vehicle.image_url, 3600);

        if (error) throw error;

        if (active) {
          setImageUri(data.signedUrl);
        }
      } catch (error) {
        console.error(
          'Грешка при зареждане на снимката:',
          error
        );
      } finally {
        if (active) {
          setImageLoading(false);
        }
      }
    }

    loadExistingImage();

    return () => {
      active = false;
    };
  }, [isEditing, vehicle?.image_url]);

  const updateField = (field, value) => {
    setForm(previous => ({
      ...previous,
      [field]: value,
    }));

    setErrors(previous => ({
      ...previous,
      [field]: '',
    }));
  };

  const hideAlert = () => {
    setAlert(current => ({
      ...current,
      visible: false,
    }));
  };

  const showAlert = ({
    title,
    message,
    type = 'info',
    confirmText = t('common.understood'),
    onConfirm,
  }) => {
    setAlert({
      visible: true,
      title,
      message,
      type,
      confirmText,
      onConfirm,
    });
  };

  const selectImage = async () => {
    if (loading) return;

    try {
      if (Platform.OS === 'ios') {
        const permission =
          await ImagePicker.requestMediaLibraryPermissionsAsync();

        if (!permission.granted) {
          showAlert({
            title: t('vehicleForm.permissionRequired'),
            message: t('vehicleForm.galleryPermission'),
            type: 'warning',
          });
          return;
        }
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets?.length) {
        const asset = result.assets[0];

        if (!asset.base64) {
          throw new Error(
            t('vehicleForm.imageReadError')
          );
        }

        setImageUri(asset.uri);
        setImageBase64(asset.base64);
        setImageRemoved(false);
      }
    } catch (error) {
      console.error('Vehicle image selection error:', error);
      showAlert({
        title: t('common.error'),
        message: t('vehicleForm.imageReadError'),
        type: 'error',
      });
    }
  };

  const removeImage = () => {
    setImageUri(null);
    setImageBase64(null);
    setImageRemoved(true);
  };

  const validateForm = () => {
    const newErrors = {};
    const currentYear = new Date().getFullYear();

    if (!form.brand.trim()) {
      newErrors.brand = t('vehicleForm.validation.brandRequired');
    }

    if (!form.model.trim()) {
      newErrors.model = t('vehicleForm.validation.modelRequired');
    }

    const year = Number(form.year);

    if (!form.year.trim()) {
      newErrors.year = t('vehicleForm.validation.yearRequired');
    } else if (
      !Number.isInteger(year) ||
      year < 1900 ||
      year > currentYear + 1
    ) {
      newErrors.year = t('vehicleForm.validation.invalidYear');
    }

    if (!form.registrationNumber.trim()) {
      newErrors.registrationNumber =
        t('vehicleForm.validation.registrationRequired');
    }

    if (!form.mileage.trim()) {
      newErrors.mileage = t('vehicleForm.validation.mileageRequired');
    } else if (
      !Number.isInteger(Number(form.mileage)) ||
      Number(form.mileage) < 0
    ) {
      newErrors.mileage =
        t('vehicleForm.validation.invalidMileage');
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (loading) return;

    if (!validateForm()) {
      showAlert({
        title: t('vehicleForm.invalidData'),
        message: t('vehicleForm.checkRequiredFields'),
        type: 'warning',
      });
      return;
    }

    if (!user) {
      showAlert({
        title: t('vehicleForm.noSession'),
        message: t('vehicleForm.loginAgain'),
        type: 'error',
      });
      return;
    }

    try {
      setLoading(true);

      let imageUrl = isEditing
        ? vehicle.image_url || null
        : null;

      if (imageRemoved) {
        imageUrl = null;
      }

      // Качваме снимка само ако е избрана нова.
      if (imageBase64 && imageUri) {
        imageUrl = await uploadVehicleImage(
          imageBase64,
          user.id,
          imageUri
        );
      }

      const vehicleData = {
        ...form,
        imageUrl,
      };

      if (isEditing) {
        await updateVehicle(
          vehicle.id,
          vehicleData,
          user.id
        );

        showAlert({
          title: t('vehicleForm.updateSuccess'),
          message:
            t('vehicleForm.updateSuccessMessage'),
          type: 'success',
          confirmText: t('vehicleForm.backToVehicle'),
          onConfirm: () => {
            hideAlert();
            navigation.goBack();
          },
        });
      } else {
        await createVehicle(vehicleData, user.id);

        showAlert({
          title: t('vehicleForm.createSuccess'),
          message:
            t('vehicleForm.createSuccessMessage'),
          type: 'success',
          confirmText: t('vehicleForm.backToGarage'),
          onConfirm: () => {
            hideAlert();
            navigation.goBack();
          },
        });
      }
    } catch (error) {
      console.error('Vehicle save error:', error);
      const message = error.code === '23505'
        ? t('vehicleForm.duplicateVehicle')
        : t('vehicleForm.saveErrorMessage');

      showAlert({
        title: t('vehicleForm.saveError'),
        message,
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  const renderInput = (
    label,
    field,
    placeholder,
    options = {}
  ) => (
    <View style={styles.inputGroup}>
      <Text style={styles.label}>
        {label}
        {options.required ? ' *' : ''}
      </Text>

      <TextInput
        style={[
          styles.input,
          errors[field] && styles.inputError,
        ]}
        value={form[field]}
        onChangeText={value => updateField(field, value)}
        placeholder={placeholder}
        placeholderTextColor={colors.textSecondary}
        keyboardType={options.keyboardType || 'default'}
        autoCapitalize={options.autoCapitalize || 'sentences'}
        maxLength={options.maxLength}
        editable={!loading}
      />

      {errors[field] ? (
        <Text style={styles.errorText}>
          {errors[field]}
        </Text>
      ) : null}
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backButton}
            disabled={loading}
          >
            <Ionicons
              name="arrow-back"
              size={23}
              color={colors.text}
            />
          </TouchableOpacity>

          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle}>
              {isEditing
                ? t('vehicleForm.editTitle')
                : t('vehicleForm.createTitle')}
            </Text>

            <Text style={styles.headerSubtitle}>
              {isEditing
                ? t('vehicleForm.editSubtitle')
                : t('vehicleForm.createSubtitle')}
            </Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>
          {t('vehicleForm.vehicleImage')}
        </Text>

        <TouchableOpacity
          style={styles.imageContainer}
          onPress={selectImage}
          activeOpacity={0.85}
          disabled={loading || imageLoading}
        >
          {imageUri ? (
            <Image
              source={{ uri: imageUri }}
              style={styles.vehicleImage}
            />
          ) : imageLoading ? (
            <ActivityIndicator
              size="large"
              color={colors.primary}
            />
          ) : (
            <View style={styles.imagePlaceholder}>
              <Ionicons
                name="car-sport-outline"
                size={64}
                color={colors.primary}
              />

              <Text style={styles.imageTitle}>
                {t('vehicleForm.imageTitle')}
              </Text>

              <Text style={styles.imageSubtitle}>
                {t('vehicleForm.imageSubtitle')}
              </Text>
            </View>
          )}

          <View style={styles.imageButton}>
            <Ionicons
              name="camera-outline"
              size={20}
              color={colors.background}
            />

            <Text style={styles.imageButtonText}>
              {imageUri ? t('vehicleForm.changeImage') : t('vehicleForm.addImage')}
            </Text>
          </View>
        </TouchableOpacity>

        {imageUri ? (
          <TouchableOpacity
            onPress={removeImage}
            style={styles.removeImageButton}
            disabled={loading}
          >
            <Ionicons
              name="trash-outline"
              size={16}
              color={colors.danger}
            />

            <Text style={styles.removeImageText}>
              {t('vehicleForm.removeImage')}
            </Text>
          </TouchableOpacity>
        ) : null}

        <Text style={styles.sectionTitle}>
          {t('vehicleForm.basicInformation')}
        </Text>

        {renderInput(t('vehicleForm.brand'), 'brand', t('vehicleForm.placeholders.brand'), {
          required: true,
        })}

        {renderInput(t('vehicleForm.model'), 'model', t('vehicleForm.placeholders.model'), {
          required: true,
        })}

        {renderInput(t('vehicleForm.year'), 'year', t('vehicleForm.placeholders.year'), {
          required: true,
          keyboardType: 'numeric',
          maxLength: 4,
        })}

        {renderInput(
          t('vehicleForm.registrationNumber'),
          'registrationNumber',
          t('vehicleForm.placeholders.registrationNumber'),
          {
            required: true,
            autoCapitalize: 'characters',
            maxLength: 12,
          }
        )}

        {renderInput(
          t('vehicleForm.vin'),
          'vin',
          t('vehicleForm.placeholders.vin'),
          {
            autoCapitalize: 'characters',
            maxLength: 17,
          }
        )}

        <Text style={styles.sectionTitle}>
          {t('vehicleForm.technicalInformation')}
        </Text>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>
            {t('vehicleForm.primaryFuelRequired')}
          </Text>

          <View style={styles.fuelContainer}>
            {primaryFuelTypes.map(type => (
              <TouchableOpacity
                key={type}
                style={[
                  styles.fuelOption,
                  form.primaryFuel === type &&
                    styles.fuelOptionSelected,
                ]}
                onPress={() => updateField('primaryFuel', type)}
                disabled={loading}
              >
                <Text
                  style={[
                    styles.fuelText,
                    form.primaryFuel === type &&
                      styles.fuelTextSelected,
                  ]}
                >
                  {t(`fuelTypes.${primaryFuelTranslationKeys[type]}`, { defaultValue: type })}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>
            {t('vehicleForm.additionalFuel')}
          </Text>

          <View style={styles.fuelContainer}>
            {additionalFuelTypes.map(option => (
              <TouchableOpacity
                key={option.value}
                style={[
                  styles.fuelOption,
                  form.additionalFuel === option.value &&
                    styles.fuelOptionSelected,
                ]}
                onPress={() =>
                  updateField('additionalFuel', option.value)
                }
                disabled={loading}
              >
                <Text
                  style={[
                    styles.fuelText,
                    form.additionalFuel === option.value &&
                      styles.fuelTextSelected,
                  ]}
                >
                  {t(`fuelTypes.${option.value}`, { defaultValue: option.label })}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {renderInput(
          t('garage.engine'),
          'engine',
          t('vehicleForm.placeholders.engine')
        )}

        {renderInput(
          t('vehicleForm.mileage'),
          'mileage',
          t('vehicleForm.placeholders.mileage'),
          {
            required: true,
            keyboardType: 'numeric',
          }
        )}

        <Text style={styles.requiredInfo}>
          {t('vehicleForm.requiredFields')}
        </Text>

        <TouchableOpacity
          style={[
            styles.saveButton,
            loading && styles.disabledButton,
          ]}
          onPress={handleSave}
          disabled={loading}
          activeOpacity={0.85}
        >
          {loading ? (
            <ActivityIndicator color={colors.background} />
          ) : (
            <>
              <Ionicons
                name="checkmark-circle-outline"
                size={22}
                color={colors.background}
              />

              <Text style={styles.saveButtonText}>
                {isEditing
                  ? t('vehicleForm.saveChanges')
                  : t('vehicleForm.saveVehicle')}
              </Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>

      <CustomAlert
        visible={alert.visible}
        title={alert.title}
        message={alert.message}
        type={alert.type}
        confirmText={alert.confirmText}
        onConfirm={alert.onConfirm || hideAlert}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xl,
  },

  backButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },

  headerTextContainer: {
    flex: 1,
  },

  headerTitle: {
    color: colors.text,
    fontSize: typography.sizes.xl,
    fontWeight: '700',
  },

  headerSubtitle: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    marginTop: 3,
  },

  sectionTitle: {
    color: colors.text,
    fontSize: typography.sizes.lg,
    fontWeight: '700',
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },

  imageContainer: {
    height: 210,
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },

  imagePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    paddingBottom: 45,
    paddingHorizontal: spacing.md,
  },

  vehicleImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },

  imageTitle: {
    color: colors.text,
    fontSize: typography.sizes.md,
    fontWeight: '600',
    marginTop: spacing.md,
    textAlign: 'center',
  },

  imageSubtitle: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    marginTop: spacing.xs,
    textAlign: 'center',
  },

  imageButton: {
    position: 'absolute',
    bottom: spacing.md,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: 10,
    gap: spacing.sm,
  },

  imageButtonText: {
    color: colors.background,
    fontWeight: '700',
    fontSize: typography.sizes.sm,
  },

  removeImageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },

  removeImageText: {
    color: colors.danger,
    fontSize: typography.sizes.sm,
  },

  inputGroup: {
    marginBottom: spacing.md,
  },

  label: {
    color: colors.text,
    fontSize: typography.sizes.sm,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },

  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    color: colors.text,
    fontSize: typography.sizes.md,
  },

  inputError: {
    borderColor: colors.danger,
  },

  errorText: {
    color: colors.danger,
    fontSize: typography.sizes.xs,
    marginTop: spacing.xs,
  },

  fuelContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },

  fuelOption: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },

  fuelOptionSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },

  fuelText: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
  },

  fuelTextSelected: {
    color: colors.background,
    fontWeight: '700',
  },

  requiredInfo: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    marginTop: spacing.md,
  },

  saveButton: {
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    borderRadius: 12,
    gap: spacing.sm,
    marginTop: spacing.lg,
  },

  disabledButton: {
    opacity: 0.6,
  },

  saveButtonText: {
    color: colors.background,
    fontSize: typography.sizes.md,
    fontWeight: '700',
  },
});
