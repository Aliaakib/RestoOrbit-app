import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { BrandLogo } from '@/components/common/BrandLogo';
import { AppButton } from '@/components/ui/AppButton';
import { AppCard } from '@/components/ui/AppCard';
import { AppInput } from '@/components/ui/AppInput';
import { LocationPickerModal } from '@/components/ui/LocationPickerModal';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { useAuth } from '@/hooks/useAuth';
import { AUTH_ROUTES } from '@/navigation/routes';
import { getReadableErrorMessage } from '@/services/api/apiError';
import { locationService } from '@/services/api/locationService';
import { onboardingService } from '@/services/api/onboardingService';
import { colors } from '@/theme/colors';
import { radii, spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { validateEmail, validatePassword } from '@/utils/validators';

const STEPS = [
  { key: 'organization', title: 'Organization' },
  { key: 'admin', title: 'Admin' },
  { key: 'store', title: 'Primary Store' },
  { key: 'modules', title: 'Modules' },
];

const CODE_REGEX = /^\d{5}$/;

/**
 * 4-Step Organization Onboarding Wizard mirroring resto-orbit-frontend OrganizationOnboardingView.jsx.
 * Auto-authenticates upon completion via POST /onboarding/complete.
 */
export function RegisterScreen({ navigation }) {
  const { signInWithSession } = useAuth();
  const [step, setStep] = useState(0);
  const [validating, setValidating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');

  // Step 0: Organization
  const [orgName, setOrgName] = useState('');
  const [legalName, setLegalName] = useState('');
  const [orgPhone, setOrgPhone] = useState('');

  // Step 1: Admin
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPhone, setAdminPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Step 2: Primary Store
  const [storeName, setStoreName] = useState('');
  const [storeCode, setStoreCode] = useState('');
  const [storeAddress, setStoreAddress] = useState('');
  const [country, setCountry] = useState('United States');
  const [countryCode, setCountryCode] = useState('US');
  const [stateName, setStateName] = useState('');
  const [stateCode, setStateCode] = useState('');
  const [city, setCity] = useState('');
  const [storePhone, setStorePhone] = useState('');

  // Location Picker State
  const [countries, setCountries] = useState([]);
  const [states, setStates] = useState([]);
  const [cities, setCities] = useState([]);
  const [loadingLocations, setLoadingLocations] = useState(false);
  const [locationModal, setLocationModal] = useState(null); // 'country' | 'state' | 'city' | null

  // Step 3: Modules
  const [modules, setModules] = useState([]);
  const [loadingModules, setLoadingModules] = useState(true);
  const [selectedModules, setSelectedModules] = useState([]);

  useEffect(() => {
    let active = true;
    onboardingService
      .getModules()
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res?.modules) ? res.modules : [];
        setModules(list);
        setSelectedModules(list.filter((m) => m.defaultEnabled !== false).map((m) => m.key));
      })
      .catch(() => {
        // fallback empty list handled gracefully
      })
      .finally(() => {
        if (active) setLoadingModules(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    locationService
      .getCountries()
      .then((res) => {
        if (Array.isArray(res?.countries)) setCountries(res.countries);
      })
      .catch(() => {});
  }, []);

  async function openLocationModal(type) {
    Keyboard.dismiss();
    setLocationModal(type);
    setLoadingLocations(true);
    try {
      if (type === 'country') {
        if (countries.length === 0) {
          const res = await locationService.getCountries();
          setCountries(res?.countries || []);
        }
      } else if (type === 'state') {
        const res = await locationService.getStates({ country });
        setStates(res?.states || []);
      } else if (type === 'city') {
        const res = await locationService.getCities({ country, state: stateName });
        setCities(res?.cities || []);
      }
    } catch {
      // allow manual entry via LocationPickerModal
    } finally {
      setLoadingLocations(false);
    }
  }

  function generateStoreCode() {
    const code = String(Math.floor(10000 + Math.random() * 90000));
    setStoreCode(code);
    setErrors((prev) => ({ ...prev, storeCode: undefined }));
  }

  function validateLocalStep(currentStep) {
    const next = {};
    if (currentStep === 0) {
      if (!orgName.trim() || orgName.trim().length < 2) {
        next.orgName = 'Organization name must be at least 2 characters.';
      }
      if (!legalName.trim() || legalName.trim().length < 2) {
        next.legalName = 'Legal business name must be at least 2 characters.';
      }
    } else if (currentStep === 1) {
      if (!firstName.trim()) next.firstName = 'First name is required.';
      if (!lastName.trim()) next.lastName = 'Last name is required.';
      const emailErr = validateEmail(adminEmail);
      if (emailErr) next.adminEmail = emailErr;
      if (!adminPhone.trim() || adminPhone.trim().length < 3) {
        next.adminPhone = 'Phone number is required.';
      }
      const pwdErr = validatePassword(password);
      if (pwdErr) next.password = pwdErr;
      if (password !== confirmPassword) {
        next.confirmPassword = 'Passwords do not match.';
      }
    } else if (currentStep === 2) {
      if (!storeName.trim() || storeName.trim().length < 2) {
        next.storeName = 'Store name must be at least 2 characters.';
      }
      if (!CODE_REGEX.test(storeCode.trim())) {
        next.storeCode = 'Store code must be strictly 5 numeric digits.';
      }
      if (!storeAddress.trim() || storeAddress.trim().length < 5) {
        next.storeAddress = 'Address must be at least 5 characters.';
      }
      if (!country.trim()) next.country = 'Country is required.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleNext() {
    setFormError('');
    if (!validateLocalStep(step)) return;

    const currentKey = STEPS[step].key;
    if (currentKey === 'organization' || currentKey === 'admin' || currentKey === 'store') {
      setValidating(true);
      try {
        const data =
          currentKey === 'organization'
            ? { name: orgName.trim(), legalName: legalName.trim(), phone: orgPhone.trim() }
            : currentKey === 'admin'
              ? {
                  firstName: firstName.trim(),
                  lastName: lastName.trim(),
                  email: adminEmail.trim().toLowerCase(),
                  phone: adminPhone.trim(),
                  password,
                  confirmPassword,
                }
              : {
                  name: storeName.trim(),
                  code: storeCode.trim(),
                  address: storeAddress.trim(),
                  country: country.trim(),
                  countryCode: countryCode || undefined,
                  state: stateName.trim() || undefined,
                  stateCode: stateCode || undefined,
                  city: city.trim() || undefined,
                  phone: storePhone.trim() || undefined,
                };
        await onboardingService.validateStep({ step: currentKey, data });
        setStep((prev) => prev + 1);
      } catch (err) {
        setFormError(getReadableErrorMessage(err, 'Please verify the entered details.'));
      } finally {
        setValidating(false);
      }
    } else {
      setStep((prev) => prev + 1);
    }
  }

  function toggleModule(key) {
    setSelectedModules((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  }

  async function handleComplete() {
    setFormError('');
    setSubmitting(true);
    try {
      const payload = {
        organization: {
          name: orgName.trim(),
          legalName: legalName.trim(),
          phone: orgPhone.trim() || undefined,
        },
        admin: {
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: adminEmail.trim().toLowerCase(),
          phone: adminPhone.trim(),
          password,
          confirmPassword,
        },
        store: {
          name: storeName.trim(),
          code: storeCode.trim(),
          address: storeAddress.trim(),
          country: country.trim(),
          countryCode: countryCode || undefined,
          state: stateName.trim() || undefined,
          stateCode: stateCode || undefined,
          city: city.trim() || undefined,
          phone: storePhone.trim() || undefined,
        },
        modules: selectedModules,
      };

      const result = await onboardingService.completeOnboarding(payload);
      await signInWithSession(result);
    } catch (err) {
      if (err?.status === 409) {
        setStep(1);
        setFormError(getReadableErrorMessage(err, 'Admin email already exists.'));
      } else {
        Alert.alert('Onboarding Failed', getReadableErrorMessage(err));
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ScreenContainer scrollable contentStyle={styles.container}>
      <View style={styles.logoWrap}>
        <BrandLogo variant="horizontal" width={200} height={48} />
      </View>

      <AppCard style={styles.card}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>Organization Setup</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => navigation.navigate(AUTH_ROUTES.SIGN_IN)}
          >
            <Text style={styles.linkText}>Already have an account?</Text>
          </Pressable>
        </View>

        {/* Stepper Indicator */}
        <View style={styles.stepperRow}>
          {STEPS.map((s, idx) => {
            const active = idx === step;
            const completed = idx < step;
            return (
              <View key={s.key} style={styles.stepItem}>
                <View
                  style={[
                    styles.stepCircle,
                    active && styles.stepCircleActive,
                    completed && styles.stepCircleDone,
                  ]}
                >
                  {completed ? (
                    <Ionicons name="checkmark" size={14} color={colors.textInverse} />
                  ) : (
                    <Text style={[styles.stepNum, active && styles.stepNumActive]}>{idx + 1}</Text>
                  )}
                </View>
                <Text style={[styles.stepLabel, active && styles.stepLabelActive]} numberOfLines={1}>
                  {s.title}
                </Text>
              </View>
            );
          })}
        </View>

        {formError ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{formError}</Text>
          </View>
        ) : null}

        {step === 0 ? (
          <>
            <AppInput
              label="Organization Name *"
              value={orgName}
              onChangeText={setOrgName}
              placeholder="RestoOrbit Hospitality Group"
              autoCapitalize="words"
              error={errors.orgName}
            />
            <AppInput
              label="Legal Business Name *"
              value={legalName}
              onChangeText={setLegalName}
              placeholder="RestoOrbit Hospitality LLC"
              autoCapitalize="words"
              error={errors.legalName}
            />
            <AppInput
              label="Organization Phone (Optional)"
              value={orgPhone}
              onChangeText={setOrgPhone}
              placeholder="+1 (555) 234-5678"
              keyboardType="phone-pad"
            />
          </>
        ) : null}

        {step === 1 ? (
          <>
            <View style={styles.rowInputs}>
              <AppInput
                label="First Name *"
                value={firstName}
                onChangeText={setFirstName}
                placeholder="Sarah"
                autoCapitalize="words"
                error={errors.firstName}
                style={styles.halfInput}
              />
              <AppInput
                label="Last Name *"
                value={lastName}
                onChangeText={setLastName}
                placeholder="Jenkins"
                autoCapitalize="words"
                error={errors.lastName}
                style={styles.halfInput}
              />
            </View>
            <AppInput
              label="Admin Email *"
              value={adminEmail}
              onChangeText={setAdminEmail}
              placeholder="owner@restaurant.com"
              keyboardType="email-address"
              autoCapitalize="none"
              error={errors.adminEmail}
            />
            <AppInput
              label="Admin Phone *"
              value={adminPhone}
              onChangeText={setAdminPhone}
              placeholder="+1 (555) 987-6543"
              keyboardType="phone-pad"
              error={errors.adminPhone}
            />
            <AppInput
              label="Password *"
              value={password}
              onChangeText={setPassword}
              placeholder="At least 6 characters"
              secureTextEntry
              error={errors.password}
            />
            <AppInput
              label="Confirm Password *"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Re-enter password"
              secureTextEntry
              error={errors.confirmPassword}
            />
          </>
        ) : null}

        {step === 2 ? (
          <>
            <AppInput
              label="Primary Store Name *"
              value={storeName}
              onChangeText={setStoreName}
              placeholder="Downtown Bistro (Main)"
              autoCapitalize="words"
              error={errors.storeName}
            />
            <View style={styles.codeRow}>
              <AppInput
                label="5-Digit Store Code *"
                value={storeCode}
                onChangeText={setStoreCode}
                placeholder="10101"
                keyboardType="number-pad"
                maxLength={5}
                error={errors.storeCode}
                style={styles.codeInput}
              />
              <Pressable onPress={generateStoreCode} style={styles.genBtn}>
                <Ionicons name="sparkles-outline" size={16} color={colors.primary} />
                <Text style={styles.genBtnText}>Auto</Text>
              </Pressable>
            </View>
            <AppInput
              label="Street Address *"
              value={storeAddress}
              onChangeText={setStoreAddress}
              placeholder="123 Main Street, Suite 100"
              error={errors.storeAddress}
            />

            <Text style={styles.fieldLabel}>Country *</Text>
            <Pressable onPress={() => openLocationModal('country')} style={styles.pickerBtn}>
              <Text style={styles.pickerValue}>{country || 'Select Country'}</Text>
              <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
            </Pressable>
            {errors.country ? <Text style={styles.inlineErr}>{errors.country}</Text> : null}

            <View style={styles.rowInputs}>
              <View style={styles.halfInput}>
                <Text style={styles.fieldLabel}>State / Province</Text>
                <Pressable onPress={() => openLocationModal('state')} style={styles.pickerBtn}>
                  <Text style={stateName ? styles.pickerValue : styles.pickerPlaceholder} numberOfLines={1}>
                    {stateName || 'Select State'}
                  </Text>
                  <Ionicons name="chevron-down" size={16} color={colors.textMuted} />
                </Pressable>
              </View>
              <View style={styles.halfInput}>
                <Text style={styles.fieldLabel}>City</Text>
                <Pressable onPress={() => openLocationModal('city')} style={styles.pickerBtn}>
                  <Text style={city ? styles.pickerValue : styles.pickerPlaceholder} numberOfLines={1}>
                    {city || 'Select City'}
                  </Text>
                  <Ionicons name="chevron-down" size={16} color={colors.textMuted} />
                </Pressable>
              </View>
            </View>

            <AppInput
              label="Store Phone (Optional)"
              value={storePhone}
              onChangeText={setStorePhone}
              placeholder="+1 (555) 111-2222"
              keyboardType="phone-pad"
            />
          </>
        ) : null}

        {step === 3 ? (
          <View style={styles.modulesWrap}>
            <Text style={styles.helperText}>
              Select the operational modules to enable for your primary store.
            </Text>
            {loadingModules ? (
              <ActivityIndicator size="small" color={colors.primary} style={{ marginVertical: spacing.lg }} />
            ) : (
              modules.map((mod) => {
                const enabled = selectedModules.includes(mod.key);
                return (
                  <Pressable
                    key={mod.key}
                    onPress={() => toggleModule(mod.key)}
                    style={[styles.moduleRow, enabled && styles.moduleRowActive]}
                  >
                    <View style={styles.moduleTextWrap}>
                      <Text style={styles.moduleTitle}>{mod.label}</Text>
                      <Text style={styles.moduleDesc} numberOfLines={2}>
                        {mod.description}
                      </Text>
                    </View>
                    <Switch
                      value={enabled}
                      onValueChange={() => toggleModule(mod.key)}
                      trackColor={{ false: colors.border, true: colors.primary }}
                      thumbColor={colors.textInverse}
                    />
                  </Pressable>
                );
              })
            )}
          </View>
        ) : null}

        <View style={styles.navBtns}>
          {step > 0 ? (
            <AppButton
              label="Back"
              variant="secondary"
              onPress={() => {
                setFormError('');
                setStep((prev) => prev - 1);
              }}
              style={styles.halfBtn}
            />
          ) : null}

          {step < STEPS.length - 1 ? (
            <AppButton
              label="Continue"
              onPress={handleNext}
              loading={validating}
              style={step > 0 ? styles.halfBtn : styles.fullBtn}
            />
          ) : (
            <AppButton
              label="Complete Setup"
              onPress={handleComplete}
              loading={submitting}
              style={styles.halfBtn}
            />
          )}
        </View>
      </AppCard>

      <LocationPickerModal
        visible={locationModal === 'country'}
        title="Select Country"
        items={countries}
        loading={loadingLocations}
        selectedValue={country}
        onSelect={(item) => {
          setCountry(item.name);
          setCountryCode(item.iso2 || '');
          setStateName('');
          setStateCode('');
          setCity('');
        }}
        onClose={() => setLocationModal(null)}
      />

      <LocationPickerModal
        visible={locationModal === 'state'}
        title="Select State / Province"
        items={states}
        loading={loadingLocations}
        selectedValue={stateName}
        onSelect={(item) => {
          setStateName(item.name);
          setStateCode(item.code || '');
          setCity('');
        }}
        onClose={() => setLocationModal(null)}
      />

      <LocationPickerModal
        visible={locationModal === 'city'}
        title="Select City"
        items={cities}
        loading={loadingLocations}
        selectedValue={city}
        onSelect={(item) => setCity(item.name)}
        onClose={() => setLocationModal(null)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: { justifyContent: 'center' },
  logoWrap: { alignItems: 'center', marginBottom: spacing.md },
  card: { padding: spacing.lg },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: spacing.md,
  },
  title: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  linkText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.medium,
    color: colors.primary,
  },
  stepperRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  stepItem: { alignItems: 'center', flex: 1 },
  stepCircle: {
    width: 26,
    height: 26,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCircleActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  stepCircleDone: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
  stepNum: { fontSize: 12, fontWeight: typography.weights.bold, color: colors.textSecondary },
  stepNumActive: { color: colors.textInverse },
  stepLabel: { marginTop: 4, fontSize: 11, color: colors.textMuted, fontWeight: typography.weights.medium },
  stepLabelActive: { color: colors.primary, fontWeight: typography.weights.bold },
  errorBanner: {
    backgroundColor: colors.dangerSoft,
    padding: spacing.sm,
    borderRadius: radii.sm,
    marginBottom: spacing.md,
  },
  errorBannerText: {
    fontSize: typography.sizes.sm,
    color: colors.dangerAccent,
    fontWeight: typography.weights.medium,
  },
  rowInputs: { flexDirection: 'row', gap: spacing.sm },
  halfInput: { flex: 1 },
  codeRow: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
  codeInput: { flex: 1 },
  genBtn: {
    height: 44,
    marginBottom: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  genBtnText: { fontSize: typography.sizes.sm, fontWeight: typography.weights.semibold, color: colors.primary },
  fieldLabel: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  pickerBtn: {
    height: 44,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  pickerValue: { flex: 1, fontSize: typography.sizes.sm, color: colors.textPrimary },
  pickerPlaceholder: { flex: 1, fontSize: typography.sizes.sm, color: colors.textMuted },
  inlineErr: { fontSize: typography.sizes.xs, color: colors.danger, marginTop: -spacing.sm, marginBottom: spacing.sm },
  modulesWrap: { gap: spacing.xs, marginBottom: spacing.sm },
  helperText: { fontSize: typography.sizes.xs, color: colors.textSecondary, marginBottom: spacing.xs },
  moduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
    gap: spacing.sm,
  },
  moduleRowActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  moduleTextWrap: { flex: 1 },
  moduleTitle: { fontSize: typography.sizes.sm, fontWeight: typography.weights.bold, color: colors.textPrimary },
  moduleDesc: { fontSize: 11, color: colors.textSecondary, marginTop: 2 },
  navBtns: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  halfBtn: { flex: 1 },
  fullBtn: { width: '100%' },
});
