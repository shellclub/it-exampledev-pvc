export const ROLES = {
  admin: { label: 'ฝ่ายบุคลากร', color: 'primary', icon: 'mdi-account-tie' },
  evaluatee: {
    label: 'ผู้รับการประเมิน',
    color: 'success',
    icon: 'mdi-account-school',
  },
  evaluator: {
    label: 'กรรมการผู้ประเมิน',
    color: 'warning',
    icon: 'mdi-account-check',
  },
};

export const ROLE_OPTIONS = Object.entries(ROLES).map(([value, r]) => ({
  value,
  title: r.label,
}));
