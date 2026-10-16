const normalizePakistaniPhoneNumber = (value) => {
  if (typeof value !== "string") return null;

  const compact = value.trim().replace(/[\s().-]/g, "");

  if (/^\+923\d{9}$/.test(compact)) return compact;
  if (/^923\d{9}$/.test(compact)) return `+${compact}`;
  if (/^03\d{9}$/.test(compact)) return `+92${compact.slice(1)}`;

  return null;
};

const getPhoneLookupValues = (phoneNo) => [phoneNo, `0${phoneNo.slice(3)}`];

module.exports = { normalizePakistaniPhoneNumber, getPhoneLookupValues };
