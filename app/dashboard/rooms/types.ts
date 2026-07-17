export interface State {
  selectedFloor: string;
  selectedStatus: string;
  selectedType: string;
  viewMode: "grid" | "list";
  selectedRoomId: string | null;
  collapsedFloors: Record<number, boolean>;
}

export type Action =
  | { type: "SET_FLOOR"; payload: string }
  | { type: "SET_STATUS"; payload: string }
  | { type: "SET_TYPE"; payload: string }
  | { type: "SET_VIEW_MODE"; payload: "grid" | "list" }
  | { type: "SET_SELECTED_ROOM_ID"; payload: string | null }
  | { type: "TOGGLE_FLOOR"; payload: number };
