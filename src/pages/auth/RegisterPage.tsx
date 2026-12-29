import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, Link as RouterLink } from 'react-router-dom';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import Link from '@mui/material/Link';
import Alert from '@mui/material/Alert';
import { FormTextField } from '../../components/common/form/FormTextField';
import { PasswordStrengthMeter } from '../../components/common/PasswordStrengthMeter';
import { usePageTitle } from '../../hooks/usePageTitle';
import { useAuth } from '../../context/AuthContext';
import { registerSchema, type RegisterFormValues } from '../../schemas/authSchemas';
import { getAuthErrorMessage } from '../../utils/firebaseErrors';

export function RegisterPage() {
  usePageTitle('Create account');
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<RegisterFormValues>({
    mode: 'onTouched',
    resolver: zodResolver(registerSchema),
    defaultValues: { firstName: '', lastName: '', email: '', password: '' },
  });

  const password = useWatch({ control, name: 'password' });

  const onSubmit = async (values: RegisterFormValues) => {
    setFormError(null);
    try {
      await registerUser(values.firstName, values.lastName, values.email, values.password);
      navigate('/', { replace: true });
    } catch (error) {
      setFormError(getAuthErrorMessage(error));
    }
  };

  return (
    <Stack component="form" spacing={2.5} onSubmit={handleSubmit(onSubmit)} noValidate>
      <Box>
        <Typography variant="h1" sx={{ fontSize: '1.44rem' }}>
          Create your account
        </Typography>
        <Typography variant="body2" color="textSecondary" sx={{ mt: 0.5 }}>
          Your name, an email and a password. That’s all it takes.
        </Typography>
      </Box>
      {formError && <Alert severity="error">{formError}</Alert>}
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2.5}>
        <FormTextField name="firstName" control={control} label="First name" autoComplete="given-name" />
        <FormTextField name="lastName" control={control} label="Last name" autoComplete="family-name" />
      </Stack>
      <FormTextField name="email" control={control} label="Email" type="email" autoComplete="email" />
      <FormTextField
        name="password"
        control={control}
        label="Password"
        type="password"
        autoComplete="new-password"
        helperText="At least 8 characters, with upper and lower case letters and a number."
      />
      <PasswordStrengthMeter password={password} />
      <Button type="submit" variant="contained" size="large" loading={isSubmitting}>
        Create account
      </Button>
      <Typography variant="body2" >
        Already have an account?{' '}
        <Link component={RouterLink} to="/login">
          Sign in
        </Link>
      </Typography>
    </Stack>
  );
}
