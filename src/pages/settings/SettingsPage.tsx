import { useEffect } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Avatar from '@mui/material/Avatar';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import MenuItem from '@mui/material/MenuItem';
import { Link as RouterLink, useSearchParams } from 'react-router-dom';
import { LoadingState } from '../../components/common/LoadingState';
import { Panel } from '../../components/common/Panel';
import { NotificationsSection } from '../../components/settings/NotificationsSection';
import { TOUCH } from '../../theme/theme';
import { PageHeader } from '../../components/common/PageHeader';
import { CategoriesSection } from '../../components/settings/CategoriesSection';
import { TagsSection } from '../../components/settings/TagsSection';
import { PreferencesSection } from '../../components/settings/PreferencesSection';
import { FormTextField } from '../../components/common/form/FormTextField';
import { FormSelect } from '../../components/common/form/FormSelect';
import { FormAutocomplete } from '../../components/common/form/FormAutocomplete';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { profileSchema, type ProfileFormValues } from '../../schemas/authSchemas';
import { currencyOptions } from '../../config/currencies';
import { countryOptions } from '../../config/countries';
import { getTimezoneOptions } from '../../config/timezones';
import { getAuthErrorMessage } from '../../utils/firebaseErrors';

const timezoneOptions = getTimezoneOptions();
const currencySelectOptions = currencyOptions.map((c) => ({
  value: c.code,
  label: `${c.symbol} ${c.code} · ${c.label}`,
}));
const countrySelectOptions = countryOptions.map((c) => ({ value: c, label: c }));

function ProfileSection() {
  const { user, profile, profileLoading, updateProfile } = useAuth();
  const { success, info, error: notifyError } = useNotification();

  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting, isDirty },
  } = useForm<ProfileFormValues>({
    mode: 'onTouched',
    resolver: zodResolver(profileSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      photoURL: '',
      currency: 'INR',
      country: '',
      timezone: '',
    },
  });

  // Populate the form once the profile has loaded (or changes externally).
  useEffect(() => {
    if (profile) {
      reset({
        firstName: profile.firstName,
        lastName: profile.lastName,
        photoURL: profile.photoURL ?? '',
        currency: profile.currency,
        country: profile.country,
        timezone: profile.timezone,
      });
    }
  }, [profile, reset]);

  const photoURL = useWatch({ control, name: 'photoURL' });
  const firstName = useWatch({ control, name: 'firstName' });
  const lastName = useWatch({ control, name: 'lastName' });

  const onSubmit = async (values: ProfileFormValues) => {
    if (!isDirty) {
      info('Nothing to save. Your profile is unchanged.');
      return;
    }
    try {
      await updateProfile({
        firstName: values.firstName,
        lastName: values.lastName,
        photoURL: values.photoURL || null,
        currency: values.currency,
        country: values.country,
        timezone: values.timezone,
      });
      success('Profile updated');
    } catch (error) {
      notifyError(getAuthErrorMessage(error));
    }
  };

  if (profileLoading && !profile) {
    return (
      <Panel title="Profile" description="Your details, currency and time zone.">
        <LoadingState message="Loading your profile" shape="form" />
      </Panel>
    );
  }

  return (
    <Panel title="Profile" description="Your details, currency and time zone.">
      <Stack component="form" spacing={2.5} onSubmit={handleSubmit(onSubmit)} noValidate sx={{ maxWidth: 640 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <FormTextField name="firstName" control={control} label="First name" autoComplete="given-name" />
          <FormTextField name="lastName" control={control} label="Last name" autoComplete="family-name" />
        </Stack>
        <TextField
          label="Email"
          value={user?.email ?? ''}
          fullWidth
          disabled
          helperText="Used to sign in. It can’t be changed here."
        />
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <FormSelect name="currency" control={control} label="Currency" options={currencySelectOptions} />
          <FormSelect name="country" control={control} label="Country" options={countrySelectOptions} />
        </Stack>
        <FormAutocomplete name="timezone" control={control} label="Time zone" options={timezoneOptions} />
        <Stack direction="row" spacing={2} sx={{ alignItems: 'flex-end' }}>
          <Avatar
            src={photoURL || undefined}
            alt=""
            sx={{ width: 40, height: 40, bgcolor: 'primary.main', color: 'primary.contrastText', fontSize: 16 }}
          >
            {(firstName || lastName ? `${firstName} ${lastName}` : user?.email || 'U').trim().charAt(0).toUpperCase()}
          </Avatar>
          <FormTextField
            name="photoURL"
            control={control}
            label="Photo link (optional)"
            placeholder="https://example.com/photo.jpg"
          />
        </Stack>
        <Box sx={{ pt: 1 }}>
          <Button type="submit" variant="contained" loading={isSubmitting}>
            Save changes
          </Button>
        </Box>
      </Stack>
    </Panel>
  );
}

const SECTIONS = [
  { id: 'profile', label: 'Profile', content: <ProfileSection /> },
  { id: 'preferences', label: 'Preferences', content: <PreferencesSection /> },
  { id: 'notifications', label: 'Notifications', content: <NotificationsSection /> },
  { id: 'categories', label: 'Categories', content: <CategoriesSection /> },
  { id: 'tags', label: 'Tags', content: <TagsSection /> },
];

export function SettingsPage() {
  // The section lives in the URL, so a refresh or a shared link stays put.
  const [searchParams, setSearchParams] = useSearchParams();
  const current = SECTIONS.find((section) => section.id === searchParams.get('section')) ?? SECTIONS[0];

  return (
    <Box>
      <PageHeader title="Settings" subtitle="How Coinlo works for you." />
      <Box sx={{ display: { xs: 'block', sm: 'flex' }, gap: 4, alignItems: 'flex-start' }}>
        <TextField
          select
          label="Section"
          value={current.id}
          onChange={(event) => setSearchParams({ section: event.target.value })}
          fullWidth
          sx={{ display: { xs: 'flex', sm: 'none' }, mb: 3 }}
        >
          {SECTIONS.map((section) => (
            <MenuItem key={section.id} value={section.id}>
              {section.label}
            </MenuItem>
          ))}
        </TextField>
        <Box
          component="nav"
          aria-label="Settings sections"
          sx={{ display: { xs: 'none', sm: 'block' }, width: 176, flexShrink: 0, position: 'sticky', top: 32 }}
        >
          <List disablePadding>
            {SECTIONS.map((section) => (
              <ListItem key={section.id} disablePadding>
                <ListItemButton
                  component={RouterLink}
                  to={`/settings?section=${section.id}`}
                  selected={section.id === current.id}
                  aria-current={section.id === current.id ? 'page' : undefined}
                  sx={{
                    minHeight: 36,
                    px: 1.5,
                    py: 0,
                    borderRadius: 1,
                    typography: 'body2',
                    fontWeight: 500,
                    color: 'text.secondary',
                    [TOUCH]: { minHeight: 44 },
                    '&:hover': { color: 'text.primary' },
                    '&.Mui-selected, &.Mui-selected:hover': { bgcolor: 'action.selected', color: 'primary.main' },
                  }}
                >
                  {section.label}
                </ListItemButton>
              </ListItem>
            ))}
          </List>
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>{current.content}</Box>
      </Box>
    </Box>
  );
}
