const fs = require('fs');
const path = require('path');

const logo1Path = path.join(__dirname, 'public', 'logos', 'sun_logo.png');
const logo2Path = path.join(__dirname, 'public', 'logos', 'quality_cert.png');

const logo1 = fs.readFileSync(logo1Path).toString('base64');
const logo2 = fs.readFileSync(logo2Path).toString('base64');

const output = `// Auto-generated logo data - DO NOT EDIT
export const SUN_LOGO = "data:image/png;base64,${logo1}";
export const CERT_LOGO = "data:image/png;base64,${logo2}";
`;

fs.writeFileSync(path.join(__dirname, 'src', 'utils', 'logoData.js'), output);
console.log('Logo data file created successfully');
console.log('SUN_LOGO base64 length:', logo1.length);
console.log('CERT_LOGO base64 length:', logo2.length);
