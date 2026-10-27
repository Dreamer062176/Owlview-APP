import { useUserStore } from '@/store/user';

const ALL_PERMISSION = '*:*:*';
const ALL_ROLE = 'admin';

function toArray(value: string | string[]) {
  return Array.isArray(value) ? value : [value];
}

export function hasPermi(value: string | string[]) {
  const targets = toArray(value).filter(Boolean);
  if (!targets.length) {
    return true;
  }
  const userStore = useUserStore();
  const permissions = userStore.permissions || [];
  return permissions.includes(ALL_PERMISSION) || targets.every(item => permissions.includes(item));
}

export function hasAnyPermi(value: string | string[]) {
  const targets = toArray(value).filter(Boolean);
  if (!targets.length) {
    return true;
  }
  const userStore = useUserStore();
  const permissions = userStore.permissions || [];
  return permissions.includes(ALL_PERMISSION) || targets.some(item => permissions.includes(item));
}

export function hasRole(value: string | string[]) {
  const targets = toArray(value).filter(Boolean);
  if (!targets.length) {
    return true;
  }
  const userStore = useUserStore();
  const roles = userStore.roles || [];
  return roles.includes(ALL_ROLE) || targets.every(item => roles.includes(item));
}

export function hasAnyRole(value: string | string[]) {
  const targets = toArray(value).filter(Boolean);
  if (!targets.length) {
    return true;
  }
  const userStore = useUserStore();
  const roles = userStore.roles || [];
  return roles.includes(ALL_ROLE) || targets.some(item => roles.includes(item));
}
