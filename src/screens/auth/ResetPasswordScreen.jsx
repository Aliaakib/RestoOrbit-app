import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BrandLogo } from '@/components/common/BrandLogo';
import { AppButton } from '@/components/ui/AppButton';
import { AppCard } from '@/components/ui/AppCard';
import { AppInput } from '@/components/ui/AppInput';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { VALIDATION_RULES } from '@/config/constants';
import { AUTH_ROUTES } from '@/navigation/routes';
import { getReadableErrorMessage } from '@/services/api/apiError';
import { authService } from '@/services/api/authService';
import { colors } from '@/theme/colors';
import { radii, spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

/**
 * Reset Password screen mirroring resto-orbit-frontend AuthResetPassword.jsx.
 */
export function ResetPasswordScreen({ navigation, route }) {
  const initialToken = route?.params?.token || '';
  const [token, setToken] = useState(initialToken);
  const [tokenVerified, setTokenVerified] = useState(false);
  const [verifying, setVerifying] = useState(Boolean(initialToken));
  const [accountEmail, setAccountEmail] = useState('');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  async function handleVerifyToken(targetToken = token) {
    if (!String(targetToken || '').trim()) {
      setErrorMsg('Please enter the reset token from your email.');
      return;
    }
    setErrorMsg('');
    setVerifying(true);
    try {
      const res = await authService.verifyResetToken(targetToken);
      setAccountEmail(res?.email || '');
      setTokenVerified(true);
    } catch (err) {
      setTokenVerified(false);
      setErrorMsg(getReadableErrorMessage(err, 'Invalid or expired reset token.'));
    } finally {
      setVerifying(false);
    }
  }

  useEffect(() => {
    if (!initialToken) return undefined;
    let active = true;
    authService
      .verifyResetToken(initialToken)
      .then((res) => {
        if (!active) return;
        setAccountEmail(res?.email || '');
        setTokenVerified(true);
      })
      .catch((err) => {
        if (!active) return;
        setTokenVerified(false);
        setErrorMsg(getReadableErrorMessage(err, 'Invalid or expired reset token.'));
      })
      .finally(() => {
        if (active) setVerifying(false);
      });
    return () => {
      active = false;
    };
  }, [initialToken]);

  async function handleResetSubmit() {
    if (password.length < VALIDATION_RULES.MIN_PASSWORD_LENGTH) {
      setErrorMsg(`Password must be at least ${VALIDATION_RULES.MIN_PASSWORD_LENGTH} characters.`);
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setErrorMsg('');
    setSubmitting(true);
    try {
      await authService.resetPassword({ token, password, confirmPassword });
      setResetDone(true);
    } catch (err) {
      setErrorMsg(getReadableErrorMessage(err, 'Unable to reset password.'));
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
        {resetDone ? (
          <View style={styles.successBox}>
            <View style={styles.successIcon}>
              <Ionicons name="checkmark-circle-outline" size={34} color={colors.success} />
            </View>
            <Text style={styles.successTitle}>Password Reset Successful</Text>
            <Text style={styles.successSubtitle}>
              Your password has been updated. You can now sign in with your new password.
            </Text>
            <AppButton
              label="Back to Login"
              onPress={() => navigation.navigate(AUTH_ROUTES.SIGN_IN)}
              style={styles.fullBtn}
            />
          </View>
        ) : (
          <>
            <View style={styles.titleRow}>
              <Text style={styles.title}>Reset Password</Text>
              <Pressable onPress={() => navigation.navigate(AUTH_ROUTES.SIGN_IN)}>
                <Text style={styles.linkText}>Back to Login</Text>
              </Pressable>
            </View>

            {errorMsg ? (
              <View style={styles.errorBanner}>
                <Text style={styles.errorBannerText}>{errorMsg}</Text>
              </View>
            ) : null}

            {!tokenVerified ? (
              <>
                <Text style={styles.helperText}>
                  Paste the password reset token from your recovery email to verify your account.
                </Text>
                <AppInput
                  label="Reset Token"
                  value={token}
                  onChangeText={setToken}
                  placeholder="Enter reset token"
                  autoCapitalize="none"
                />
                <AppButton
                  label="Verify Token"
                  onPress={() => handleVerifyToken(token)}
                  loading={verifying}
                />
              </>
            ) : (
              <>
                {accountEmail ? (
                  <Text style={styles.helperText}>
                    Setting a new password for <Text style={styles.bold}>{accountEmail}</Text>.
                  </Text>
                ) : null}
                <AppInput
                  label="New Password"
                  value={password}
                  onChangeText={setPassword}
                  placeholder="At least 6 characters"
                  secureTextEntry
                />
                <AppInput
                  label="Confirm Password"
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder="Re-enter new password"
                  secureTextEntry
                  returnKeyType="done"
                  onSubmitEditing={handleResetSubmit}
                />
                <AppButton
                  label="Reset Password"
                  onPress={handleResetSubmit}
                  loading={submitting}
                />
              </>
            )}
          </>
        )}
      </AppCard>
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
    marginBottom: spacing.sm,
  },
  title: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  linkText: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.medium,
    color: colors.primary,
  },
  helperText: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    marginBottom: spacing.md,
    lineHeight: 20,
  },
  bold: {
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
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
  successBox: { alignItems: 'center', paddingVertical: spacing.sm },
  successIcon: {
    width: 64,
    height: 64,
    borderRadius: radii.full,
    backgroundColor: colors.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  successTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  successSubtitle: {
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  fullBtn: { width: '100%' },
});
