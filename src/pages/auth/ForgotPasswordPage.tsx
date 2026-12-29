import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link as RouterLink } from 'react-router-dom';
import { FirebaseError } from 'firebase/app';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import Link from '@mui/material/Link';
import Alert from '@mui/material/Alert';
import { FormTextField } from '../../components/common/form/FormTextField';
import { usePageTitle } from '../../hooks/usePageTitle';
import { useAuth } from '../../context/AuthContext';
import { forgotPasswordSchema, type ForgotPasswordFormValues } from '../../schemas/authSchemas';
import { getAuthErrorMessage } from '../../utils/firebaseErrors';

// Codes that would reveal whether an email is registered — treated as
// success so the response can't be used to enumerate accounts.
const ACCOUNT_ENUMERATION_CODES = new Set(['auth/user-not-found', 'auth/invalid-email']);

export function ForgotPasswordPage() {
  usePageTitle('Reset password');
  const { resetPassword } = useAuth();
  const [formError, setFormError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<ForgotPasswordFormValues>({
    mode: 'onTouched',
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = async (values: ForgotPasswordFormValues) => {
    setFormError(null);
    try {
      await resetPassword(values.email);
      setSent(true);
    } catch (error) {
      if (error instanceof FirebaseError && ACCOUNT_ENUMERATION_CODES.has(error.code)) {
        setSent(true);
        return;
      }
      setFormError(getAuthErrorMessage(error));
    }
  };

  if (sent) {
    return (
      <Stack spacing={2.5} role="status">
        <Box>
          <Typography variant="h1" sx={{ fontSize: '1.44rem' }}>
            Check your email
          </Typography>
          <Typography variant="body2" color="textSecondary" sx={{ mt: 0.5 }}>
            If there’s an account for that address, a reset link is on its way. It can take a few minutes, and may land in
            spam.
          </Typography>
        </Box>
        <Typography variant="body2" >
          <Link component={RouterLink} to="/login">
            Back to sign in
          </Link>
        </Typography>
      </Stack>
    );
  }

  return (
    <Stack component="form" spacing={2.5} onSubmit={handleSubmit(onSubmit)} noValidate>
      <Box>
        <Typography variant="h1" sx={{ fontSize: '1.44rem' }}>
          Reset your password
        </Typography>
        <Typography variant="body2" color="textSecondary" sx={{ mt: 0.5 }}>
          Enter your email and we’ll send a link to choose a new one.
        </Typography>
      </Box>
      {formError && <Alert severity="error">{formError}</Alert>}
      <FormTextField name="email" control={control} label="Email" type="email" autoComplete="email" />
      <Button type="submit" variant="contained" size="large" loading={isSubmitting}>
        Send reset link
      </Button>
      <Typography variant="body2" >
        <Link component={RouterLink} to="/login">
          Back to sign in
        </Link>
      </Typography>
    </Stack>
  );
}
