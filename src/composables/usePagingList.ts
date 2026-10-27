import type { PageResult } from '@/http/types';

export interface UsePagingListOptions<T, Q extends Record<string, any>> {
  pageSize?: number;
  buildQuery: (pageNum: number, pageSize: number) => Q;
  fetchPage: (query: Q) => Promise<PageResult<T>>;
  afterLoad?: (data: PageResult<T>, reset: boolean) => void;
}

export function usePagingList<T, Q extends Record<string, any>>(options: UsePagingListOptions<T, Q>) {
  const rows = shallowRef<T[]>([]);
  const loading = ref(false);
  const pageNum = ref(1);
  const pageSize = options.pageSize || 10;
  const total = ref(0);
  const hasMore = computed(() => rows.value.length < total.value);

  async function load(reset = false) {
    if (loading.value) {
      return;
    }
    if (reset) {
      pageNum.value = 1;
    }
    loading.value = true;
    try {
      const currentPage = pageNum.value;
      const data = await options.fetchPage(options.buildQuery(currentPage, pageSize));
      const nextRows = data.rows || [];
      rows.value = currentPage === 1 ? nextRows : [...rows.value, ...nextRows];
      total.value = data.total || 0;
      pageNum.value = currentPage + 1;
      options.afterLoad?.(data, reset);
    } finally {
      loading.value = false;
    }
  }

  function reset() {
    rows.value = [];
    total.value = 0;
    pageNum.value = 1;
  }

  function loadMore() {
    if (!loading.value && hasMore.value) {
      load();
    }
  }

  return {
    rows,
    loading,
    pageNum,
    pageSize,
    total,
    hasMore,
    load,
    loadMore,
    reset
  };
}
