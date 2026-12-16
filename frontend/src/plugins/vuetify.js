import 'vuetify/styles';
import '@mdi/font/css/materialdesignicons.css';
import { createVuetify } from 'vuetify';
import { th } from 'vuetify/locale';

export default createVuetify({
  locale: {
    locale: 'th',
    messages: { th },
  },
  theme: {
    defaultTheme: 'light',
    themes: {
      light: {
        colors: {
          primary: '#1E5AA8',
          secondary: '#5C6B7A',
          success: '#2E7D32',
          warning: '#ED6C02',
          error: '#C62828',
          background: '#F4F6F9',
        },
      },
    },
  },
  defaults: {
    VTextField: { variant: 'outlined', density: 'comfortable' },
    VSelect: { variant: 'outlined', density: 'comfortable' },
    VTextarea: { variant: 'outlined', density: 'comfortable' },
    VBtn: { rounded: 'lg' },
    VCard: { rounded: 'lg' },
  },
});
