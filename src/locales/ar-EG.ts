import component from './ar-EG/component';
import globalHeader from './ar-EG/globalHeader';
import menu from './ar-EG/menu';
import network from './ar-EG/network';
import pages from './ar-EG/pages';
import settingDrawer from './ar-EG/settingDrawer';
import settings from './ar-EG/settings';

export default {
  'navBar.lang': 'اللغات',
  'layout.user.link.help': 'المساعدة',
  'layout.user.link.privacy': 'الخصوصية',
  'layout.user.link.terms': 'الشروط',
  'app.preview.down.block': 'حمّل هذه الصفحة إلى مشروعك المحلي',
  ...globalHeader,
  ...menu,
  ...settingDrawer,
  ...settings,
  ...network,
  ...component,
  ...pages,
};
