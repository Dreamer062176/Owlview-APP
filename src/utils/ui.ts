export interface ActionOption<T extends string | number = string> {
  label: string;
  value: T;
}

export function toast(title: string, icon: UniApp.ShowToastOptions['icon'] = 'none') {
  uni.showToast({ title, icon });
}

export function successToast(title: string) {
  toast(title, 'success');
}

export function confirmAction(title: string, content: string) {
  return new Promise<boolean>(resolve => {
    uni.showModal({
      title,
      content,
      confirmColor: '#1769e0',
      success: res => resolve(res.confirm),
      fail: () => resolve(false)
    });
  });
}

export function chooseActionOption<T extends string | number>(options: ReadonlyArray<ActionOption<T>>) {
  return new Promise<ActionOption<T> | undefined>(resolve => {
    uni.showActionSheet({
      itemList: options.map(item => item.label),
      success: res => resolve(options[res.tapIndex]),
      fail: () => resolve(undefined)
    });
  });
}

export function navigateBackLater(delay = 500) {
  setTimeout(() => uni.navigateBack(), delay);
}
