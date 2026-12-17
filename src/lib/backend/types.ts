import type {
  MenuInput,
  MenuItem,
  MetodeBayar,
  NewOrderInput,
  Order,
  Role,
  SessionUser,
  StatusBayar,
  StatusPesanan,
} from "../types";

export type BackendMode = "supabase" | "demo";

export interface Backend {
  mode: BackendMode;
  /** Mode demo: masuk tanpa password dengan memilih peran. */
  signInDemo?: (role: Role) => Promise<SessionUser>;
  signIn: (email: string, password: string) => Promise<SessionUser>;
  getSession: () => Promise<SessionUser | null>;
  signOut: () => Promise<void>;
  updateAccountName: (nama: string) => Promise<SessionUser>;
  updateAccountPassword: (
    passwordLama: string,
    passwordBaru: string,
  ) => Promise<void>;

  listMenu: (options?: { includeInactive?: boolean }) => Promise<MenuItem[]>;
  createMenuItem: (input: MenuInput) => Promise<MenuItem>;
  updateMenuItem: (id: string, patch: Partial<MenuInput>) => Promise<void>;
  /** Kasir & admin boleh menandai menu habis/tersedia lagi. */
  setMenuTersedia: (id: string, tersedia: boolean) => Promise<void>;

  createOrder: (input: NewOrderInput) => Promise<Order>;
  listOrders: (tanggal: string) => Promise<Order[]>;
  getOrder: (id: string) => Promise<Order | null>;
  updateOrderStatus: (id: string, status: StatusPesanan) => Promise<void>;
  updateOrderPayment: (
    id: string,
    statusBayar: StatusBayar,
    metode: MetodeBayar | null,
  ) => Promise<void>;
}
