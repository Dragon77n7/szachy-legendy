export default async ({ send, shot, wait }) => {
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 1400, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'file:///C:/Gra/szachy/test/galeria.html' });
  await wait(1500);
  await shot('galeria');
};
