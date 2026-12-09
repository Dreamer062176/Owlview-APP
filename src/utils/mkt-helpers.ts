export const STEP_LABEL_MAP: Record<string, string> = {
  'marketing.facts': '① 商品事实卡',
  'marketing.reverse': '② 参考片拆解',
  'marketing.follow': '③ 跟拍脚本',
  'marketing.create': '④ 创意脚本'
};

export const TASK_STATUS_LABEL: Record<string, string> = {
  pending: '排队中',
  queued: '排队中',
  running: '生成中',
  submitted: '已提交',
  polling: '渲染中',
  succeeded: '已完成',
  failed: '失败',
  skipped: '已跳过'
};

export const PUBLISH_STATUS_LABEL: Record<string, string> = {
  draft: '草稿',
  ready: '就绪',
  scheduled: '已排期',
  submitting: '提交中',
  pending_review: '平台审核中',
  pending_api: '待手动发布',
  exported: '已导出待发',
  published: '已发布',
  failed: '失败/驳回'
};

export const CART_STATUS_LABEL: Record<string, string> = {
  none: '无需挂车',
  pending: '待挂车',
  attached: '已挂车',
  failed: '挂车失败'
};

export const CATEGORY_OPTIONS = [
  { value: 'beauty', label: '美妆个护' },
  { value: 'food', label: '食品饮料' },
  { value: 'apparel', label: '服饰鞋包' },
  { value: 'home', label: '家居日用' },
  { value: 'digital', label: '3C 数码' },
  { value: 'other', label: '其他类目' }
];

export const resolveMediaUrl = (url?: string): string => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  const prefix =
    import.meta.env.VITE_APP_PROXY_ENABLE === 'true'
      ? import.meta.env.VITE_APP_PROXY_PREFIX || ''
      : import.meta.env.VITE_SERVER_BASEURL || '';
  return `${prefix}${url.startsWith('/') ? url : `/${url}`}`;
};

export interface StructuredFactsCard {
  productName: string;
  category: string;
  targetAudience: string;
  sellingPoints: string[];
  painPoints: string[];
  cta: string;
  prohibitedWords: string[];
  rawFallback: string;
}

const toStringList = (val: unknown): string[] => {
  if (Array.isArray(val)) {
    return val.map((item) => String(item ?? '').trim()).filter(Boolean);
  }
  if (typeof val === 'string' && val.trim()) {
    return val
      .split(/[\n,，；;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
};

export const parseFactsCard = (factsJson?: string): StructuredFactsCard | null => {
  if (!factsJson || !factsJson.trim()) return null;
  try {
    const obj = JSON.parse(factsJson) as Record<string, unknown>;
    return {
      productName: String(obj.product_name ?? obj.productName ?? obj.title ?? '').trim(),
      category: String(obj.category ?? '').trim(),
      targetAudience: String(obj.target_audience ?? obj.targetAudience ?? obj.audience ?? '').trim(),
      sellingPoints: toStringList(obj.selling_points ?? obj.sellingPoints ?? obj.highlights),
      painPoints: toStringList(obj.pain_points ?? obj.painPoints),
      cta: String(obj.cta ?? obj.call_to_action ?? '').trim(),
      prohibitedWords: toStringList(obj.prohibited_words ?? obj.prohibitedWords ?? obj.bans),
      rawFallback: ''
    };
  } catch {
    return {
      productName: '',
      category: '',
      targetAudience: '',
      sellingPoints: [],
      painPoints: [],
      cta: '',
      prohibitedWords: [],
      rawFallback: factsJson
    };
  }
};

export const saveVideoToAlbumOrDownload = (rawUrl?: string) => {
  const url = resolveMediaUrl(rawUrl);
  if (!url) {
    uni.showToast({ title: '暂无可保存的视频地址', icon: 'none' });
    return;
  }
  // #ifdef H5
  const link = document.createElement('a');
  link.href = url;
  link.target = '_blank';
  link.download = `owlview-mkt-${Date.now()}.mp4`;
  link.click();
  uni.showToast({ title: '已触发视频下载，请保存到相册', icon: 'success' });
  // #endif
  // #ifndef H5
  uni.showLoading({ title: '正在下载视频...' });
  uni.downloadFile({
    url,
    success: (res) => {
      if (res.statusCode === 200) {
        uni.saveVideoToPhotosAlbum({
          filePath: res.tempFilePath,
          success: () => uni.showToast({ title: '已保存到系统相册', icon: 'success' }),
          fail: () => uni.showToast({ title: '保存失败，请检查相册权限', icon: 'none' })
        });
      } else {
        uni.showToast({ title: '视频下载失败', icon: 'none' });
      }
    },
    fail: () => uni.showToast({ title: '视频下载失败', icon: 'none' }),
    complete: () => uni.hideLoading()
  });
  // #endif
};
