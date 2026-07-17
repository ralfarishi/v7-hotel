export const getRoomTypeStyle = (typeName: string, roomTypes: Array<{ name: string }>) => {
  const index = roomTypes.findIndex((t) => t.name === typeName);
  const customStyles = [
    { bg: "bg-[#E6EBF4]", text: "text-[#2A4E7F]", border: "border-[#CBD7EA]" },
    { bg: "bg-[#EAE5FA]", text: "text-[#5B30CE]", border: "border-[#D6CDFA]" },
    { bg: "bg-[#FCEAEB]", text: "text-[#9F2D34]", border: "border-[#F8CCD0]" },
    { bg: "bg-[#E7F3EC]", text: "text-[#23603C]", border: "border-[#CEE8D9]" },
    { bg: "bg-[#FAF1D6]", text: "text-[#735E17]", border: "border-[#F4E2AC]" },
  ];
  return customStyles[index !== -1 ? index % customStyles.length : 0];
};

export const ROOM_STATUS_STYLES: Record<string, { text: string; dot: string }> = {
  available: { text: "text-success border-success/20 bg-[#EBF3EE]", dot: "bg-success" },
  reserved: { text: "text-warning border-warning/20 bg-[#FDF3E3]", dot: "bg-warning" },
  occupied: { text: "text-info border-info/20 bg-[#E8F0F9]", dot: "bg-info" },
  dirty: { text: "text-danger border-danger/20 bg-[#F9EBEB]", dot: "bg-danger" },
};
