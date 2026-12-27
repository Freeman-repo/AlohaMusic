'use strict';
// Puts the AlohaMusic icon and details into the .exe. Works on Linux too, where the usual tool needs Wine.
const fs = require('node:fs'), path = require('node:path');
exports.default = async ({ appOutDir, packager, electronPlatformName }) => {
  if (electronPlatformName !== 'win32') return;
  const ResEdit = await import('resedit');
  const exe = path.join(appOutDir, `${packager.appInfo.productFilename}.exe`), version = packager.appInfo.version;
  const pe = ResEdit.NtExecutable.from(fs.readFileSync(exe), { ignoreCert: true }), res = ResEdit.NtExecutableResource.from(pe);
  const icons = ResEdit.Data.IconFile.from(fs.readFileSync(path.join(__dirname, 'icon.ico'))).icons.map((i) => i.data);
  for (const group of ResEdit.Resource.IconGroupEntry.fromEntries(res.entries)) ResEdit.Resource.IconGroupEntry.replaceIconsForResource(res.entries, group.id, group.lang, icons);
  const info = ResEdit.Resource.VersionInfo.fromEntries(res.entries)[0], lang = info.getAllLanguagesForStringValues()[0];
  const [a, b, c] = version.split('.').map(Number);
  info.setFileVersion(a, b, c, 0, lang.lang); info.setProductVersion(a, b, c, 0, lang.lang);
  info.setStringValues(lang, { ProductName: 'AlohaMusic', FileDescription: 'AlohaMusic', CompanyName: 'AlohaMusic', InternalName: 'AlohaMusic', OriginalFilename: 'AlohaMusic.exe', LegalCopyright: 'GPL-3.0' });
  info.outputToResourceEntries(res.entries); res.outputResource(pe);
  fs.writeFileSync(exe, Buffer.from(pe.generate()));
};
