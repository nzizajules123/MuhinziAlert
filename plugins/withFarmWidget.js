const { withAndroidManifest, withDangerousMod } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

module.exports = function withFarmWidget(config) {
  config = withAndroidManifest(config, mod => {
    const app = mod.modResults.manifest.application[0];
    app.receiver = app.receiver || [];
    const name = 'com.muhinzialert.widget.FarmWidget';
    if (!app.receiver.some(r => r.$['android:name'] === name)) {
      app.receiver.push({
        $: { 'android:name': name, 'android:exported': 'false' },
        'intent-filter': [{ action: [{ $: { 'android:name': 'android.appwidget.action.APPWIDGET_UPDATE' } }] }],
        'meta-data': [{ $: { 'android:name': 'android.appwidget.provider', 'android:resource': '@xml/farm_widget_info' } }],
      });
    }
    return mod;
  });
  return withDangerousMod(config, ['android', async mod => {
    const source = path.join(__dirname, 'farm-widget');
    const main = path.join(mod.modRequest.platformProjectRoot, 'app', 'src', 'main');
    for (const file of ['java/com/muhinzialert/widget/FarmWidget.java', 'res/xml/farm_widget_info.xml', 'res/layout/farm_widget.xml']) {
      const dest = path.join(main, file);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.copyFileSync(path.join(source, file), dest);
    }
    return mod;
  }]);
};
