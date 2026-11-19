/* Diccionario inglés común: cabecera, navegación, selector de idioma, pie, los avisos que
   comparten las páginas de la demostración y los de validación de los formularios. El español
   es el HTML de cada página. */
window.VC_I18N_EN = Object.assign(window.VC_I18N_EN || {}, {
  'common.skip': 'Skip to content',

  'common.brand.aria': 'VENDINGCOM, home page',

  'common.lang.aria': 'Language',

  'common.nav.aria': 'Main navigation',
  'common.nav.home': 'Home',
  'common.nav.solutions': 'Solutions',
  'common.nav.demo': 'Demo',
  'common.nav.contact': 'Contact',
  'common.nav.access': 'Access',

  'common.cta.signIn': 'Sign in',
  'common.cta.haveAccess': 'I have access',
  'common.cta.requestDemo': 'Request a demo',
  'common.cta.requestAccess': 'Request access',
  'common.cta.backToPanel': 'Back to dashboard',

  'common.footer.tagline': 'Interactive web system for vending machine management.',
  'common.footer.navigation': 'Navigation',
  'common.footer.demo': 'Demo',
  'common.footer.home': 'Home',
  'common.footer.solutions': 'Solutions',
  'common.footer.preview': 'Demo',
  'common.footer.contact': 'Contact',
  'common.footer.access': 'System access',
  'common.footer.privacy': 'Privacy policy',
  'common.footer.panel': 'Main dashboard',
  'common.footer.machines': 'Machines',
  'common.footer.newMachine': 'Register a machine',
  'common.footer.customers': 'Customers',
  'common.footer.newCustomer': 'Register a customer',
  'common.footer.routes': 'Routes',
  'common.footer.roles': 'Roles and permissions',
  'common.footer.project': 'Project',
  'common.footer.developedBy': 'Developed by',
  'common.footer.stage': 'APF2 · Professional, responsive design',

  'common.demo.ribbonTitle': 'Demo environment',
  'common.demo.ribbonText': 'Sample data · Not connected to production · No action saves changes',
  'common.demo.notice': 'Sample data · Not connected to the system',
  'common.demo.simulation': 'HTML + CSS simulation',
  'common.demo.replica': 'Replica of the original app',
  'common.demo.backToPanel': '← Back to the demo dashboard',
  'common.demo.appNav': 'App navigation (demo)',
  'common.demo.closeForm': 'Close form',
  'common.demo.limited': 'Limited demo',
  'common.demo.tryFull': 'Want to try the full system?',
  'common.demo.getDemo': 'Request the demo',

  /* Avisos de validación de los formularios (los pone i18n.js en inglés; en español se dejan
     los del navegador). */
  'common.validation.required': 'Please fill out this field.',
  'common.validation.checkbox': 'Please check this box if you want to proceed.',
  'common.validation.radio': 'Please select one of these options.',
  'common.validation.select': 'Please select an item in the list.',
  'common.validation.file': 'Please select a file.',
  'common.validation.email': 'Please enter a valid email address, like name@company.com.',
  'common.validation.url': 'Please enter a valid web address, starting with https://.',
  'common.validation.number': 'Please enter a number.',
  'common.validation.pattern': 'Please match the requested format.',
  'common.validation.tooShort': "Please enter at least {min} characters (you've entered {actual}).",
  'common.validation.tooLong': "Please enter no more than {max} characters (you've entered {actual}).",
  'common.validation.min': 'Value must be greater than or equal to {min}.',
  'common.validation.max': 'Value must be less than or equal to {max}.',
  'common.validation.step': 'Please enter a valid value. The two nearest valid values are {lower} and {upper}.',
  'common.validation.invalid': 'Please enter a valid value.'
});
