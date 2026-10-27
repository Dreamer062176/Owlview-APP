export const LEGACY_LEAVE_FLOW_OPTIONS = [
  { value: 'leave1', label: '请假申请-普通' },
  { value: 'leave2', label: '请假申请-排他网关' },
  { value: 'leave3', label: '请假申请-并行网关' },
  { value: 'leave4', label: '请假申请-会签' },
  { value: 'leave5', label: '请假申请-并行会签网关' },
  { value: 'leave6', label: '请假申请-排他并行会签' }
] as const;

export const LEAVE_TYPE_OPTIONS = [
  { value: '1', label: '事假' },
  { value: '2', label: '调休' },
  { value: '3', label: '病假' },
  { value: '4', label: '婚假' }
] as const;

export const LEAVE_TYPE_TEXT = LEAVE_TYPE_OPTIONS.reduce<Record<string, string>>((map, item) => {
  map[item.value] = item.label;
  return map;
}, {});
