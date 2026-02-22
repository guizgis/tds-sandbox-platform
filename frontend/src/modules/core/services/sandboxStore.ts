import { create } from 'zustand';

export interface Sandbox {
  key: string;
  name: string;
  type: 'DEV' | 'RUN';
  status: '运行中' | '已终止' | '配置中' | '已失败';
  image: string;
  resource: string;
  createdAt: string;
  ttl: string;
}

interface SandboxState {
  sandboxes: Sandbox[];
  addSandbox: (sb: { name: string; type: 'DEV' | 'RUN'; ttl: number; image: string; resource: string }) => void;
  terminateSandbox: (key: string) => void;
}

export const useSandboxStore = create<SandboxState>((set) => ({
  sandboxes: [
    {
      key: '1',
      name: '交互式分析-001',
      type: 'DEV',
      status: '运行中',
      image: 'tds/python-3.9-data-science:v2',
      resource: 'standard',
      createdAt: '2023-10-27 10:00:00',
      ttl: '剩余 2小时 15分',
    }
  ],
  addSandbox: (sb) => set((state) => ({
    sandboxes: [
      {
        key: Date.now().toString(),
        name: sb.name,
        type: sb.type,
        status: '配置中',
        image: sb.image,
        resource: sb.resource,
        createdAt: new Date().toLocaleString('zh-CN'),
        ttl: `剩余 ${sb.ttl}小时 00分`,
      },
      ...state.sandboxes,
    ]
  })),
  terminateSandbox: (key) => set((state) => ({
    sandboxes: state.sandboxes.map(s => s.key === key ? { ...s, status: '已终止' as const, ttl: '已手动终止' } : s)
  })),
}));
