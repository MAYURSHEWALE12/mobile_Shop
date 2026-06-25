export const fmt = (rs) => `₹${(rs || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

export const initials = (name) => {
  if (!name) return 'U';
  return name.split(' ').filter(Boolean).map(w => w[0]).join('').substring(0, 2).toUpperCase();
};

export const getTier = (spent) => {
  if (spent > 500000) return { label: 'Gold', bg: '#FEF3C7', color: '#D97706' };
  if (spent > 100000) return { label: 'Silver', bg: '#F1F5F9', color: '#64748B' };
  return { label: 'Standard', bg: '#EEF2FF', color: '#4338CA' };
};

export const avatarColors = ['#4338CA', '#7C3AED', '#059669', '#DC2626', '#D97706'];

export const CATEGORY_STYLES = {
  rent:           { bg: '#EEF2FF', label: 'Rent' },
  salaries:       { bg: '#ECFDF5', label: 'Salaries' },
  utilities:      { bg: '#FEF3C7', label: 'Utilities' },
  stock_purchase: { bg: '#EDE9FE', label: 'Stock' },
  misc:           { bg: '#F1F5F9', label: 'Misc' },
};
