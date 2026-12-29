import component from './tr-TR/component';
import globalHeader from './tr-TR/globalHeader';
import menu from './tr-TR/menu';
import network from './tr-TR/network';
import pages from './tr-TR/pages';
import settingDrawer from './tr-TR/settingDrawer';
import settings from './tr-TR/settings';

export default {
  'navBar.lang': 'Diller',
  'layout.user.link.help': 'Yardım',
  'layout.user.link.privacy': 'Gizlilik',
  'layout.user.link.terms': 'Koşullar',
  'app.preview.down.block': 'Bu sayfayı yerel projenize indirin',
  ...globalHeader,
  ...menu,
  ...settingDrawer,
  ...settings,
  ...network,
  ...component,
  ...pages,
};
