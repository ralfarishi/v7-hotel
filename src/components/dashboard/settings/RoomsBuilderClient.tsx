"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { InfoCircle, Trash, Plus, Database, WarningTriangle, DoubleCheck, Refresh, Check } from "iconoir-react";
import { Button } from "@/components/ui/button";

import { bulkGenerateRoomsAction, deleteRoomAction, clearFloorAction } from "@/actions/rooms";
import { RoomGeneratorForm } from "./rooms-builder/RoomGeneratorForm";
import { FloorPanel } from "./rooms-builder/FloorPanel";
import type { RoomRow, RoomTypeRow } from "./rooms-builder/types";

type RoomsBuilderClientProps = {
  initialRooms: RoomRow[];
  roomTypes: RoomTypeRow[];
};

export function RoomsBuilderClient({ initialRooms, roomTypes }: RoomsBuilderClientProps) {
  const state = useRoomsBuilderState(initialRooms, roomTypes);

  const {
    floor, setFloor,
    generationType, setGenerationType,
    startRoom, setStartRoom,
    endRoom, setEndRoom,
    roomList, setRoomList,
    parity, setParity,
    roomTypeId, setRoomTypeId,
    error, success,
    isSubmitting,
    deletingRoomId,
    clearingFloor,
    generatorMode, setGeneratorMode,
    startFloor, setStartFloor,
    endFloor, setEndFloor,
    roomsPerFloor, setRoomsPerFloor,
    numberingStyle, setNumberingStyle,
    mixedTypes, setMixedTypes,
    blocks, setBlocks,
    isPreviewMode, previewRooms,
    generatePreview, handleCancelPreview, handleSaveWizard,
    handleCycleRoomType, handleToggleExclude,
    roomsByFloor, sortedFloors,
    handleGenerate,
    handleDeleteRoom, handleDeleteRequest,
    handleClearFloor, handleClearRequest
  } = state;


  return (
    <div className="flex flex-col gap-6 w-full">
      {/* Title section */}
      <div className="flex items-center gap-3">
        <div className="p-2 border border-border/50 rounded-full text-secondary">
          <Database className="size-5 text-primary" />
        </div>
        <div className="flex flex-col">
          <h2 className="font-display text-h3 text-secondary font-bold">
            Rooms Layout Builder
          </h2>
          <span className="text-xs text-muted">
            Configure the physical room numbers and floors to match your {"hotel's"} actual layout.
          </span>
        </div>
      </div>

      {/* Messaging area */}
      {error && (
        <div className="bg-danger text-foreground p-4 rounded-card text-xs font-bold flex items-start gap-2.5 shadow-sm">
          <WarningTriangle className="size-4 shrink-0 mt-0.5 text-foreground" />
          <div className="flex flex-col gap-1">
            <span className="font-bold">Execution Denied</span>
            <span>{error}</span>
          </div>
        </div>
      )}

      {success && (
        <div className="bg-success text-foreground p-4 rounded-card text-xs font-bold flex items-start gap-2.5 shadow-sm">
          <DoubleCheck className="size-4 shrink-0 mt-0.5 text-foreground" />
          <div className="flex flex-col gap-1">
            <span className="font-bold">Rooms Processed</span>
            <span>
              Successfully created {success.createdCount} room{success.createdCount === 1 ? "" : "s"}.
            </span>
            {success.skipped.length > 0 && (
              <span className="text-foreground/80 text-[11px] font-normal mt-1 leading-relaxed">
                Skipped {success.skipped.length} existing room number{success.skipped.length === 1 ? "" : "s"}:{" "}
                <span className="font-mono">{success.skipped.join(", ")}</span>
              </span>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left column: Room generator settings */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          <RoomGeneratorForm
            roomTypes={roomTypes}
            isSubmitting={isSubmitting}
            onGenerate={handleGenerate}
            floor={floor}
            setFloor={setFloor}
            generationType={generationType}
            setGenerationType={setGenerationType}
            startRoom={startRoom}
            setStartRoom={setStartRoom}
            endRoom={endRoom}
            setEndRoom={setEndRoom}
            roomList={roomList}
            setRoomList={setRoomList}
            parity={parity}
            setParity={setParity}
            roomTypeId={roomTypeId}
            setRoomTypeId={setRoomTypeId}
            // Wizard properties
            generatorMode={generatorMode}
            setGeneratorMode={setGeneratorMode}
            startFloor={startFloor}
            setStartFloor={setStartFloor}
            endFloor={endFloor}
            setEndFloor={setEndFloor}
            roomsPerFloor={roomsPerFloor}
            setRoomsPerFloor={setRoomsPerFloor}
            numberingStyle={numberingStyle}
            setNumberingStyle={setNumberingStyle}
            mixedTypes={mixedTypes}
            setMixedTypes={setMixedTypes}
            blocks={blocks}
            setBlocks={setBlocks}
            onPreview={generatePreview}
            isPreviewMode={isPreviewMode}
            onCancelPreview={handleCancelPreview}
          />
        </div>

        {/* Right column: Room visualizer */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          {isPreviewMode && (
            <div className="bg-[#FDF3E3] border border-warning/30 rounded-card p-4 flex flex-col sm:flex-row items-center justify-between gap-3 animate-fadeIn shadow-sm">
              <div className="flex flex-col gap-1 text-xs">
                <span className="font-bold text-[#C9882A] flex items-center gap-1.5">
                  <InfoCircle className="size-4 text-[#C9882A]" /> Active Layout Preview
                </span>
                <p className="text-muted leading-relaxed">
                  Review the layout before database insert. 
                  Click a cell to <b>Exclude</b> it, or hover & click <span className="inline-flex items-center align-middle font-mono px-1 py-0.2 bg-foreground border rounded text-[9px]"><Refresh className="size-2.5 mr-0.5 inline animate-spin-once" />cycle</span> to rotate room types.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCancelPreview}
                  className="h-8 text-[10px] font-bold uppercase tracking-wider cursor-pointer"
                >
                  Cancel
                </Button>
                <Button
                  variant="default"
                  size="sm"
                  disabled={isSubmitting}
                  onClick={handleSaveWizard}
                  className="h-8 text-[10px] font-bold uppercase tracking-wider bg-[#4A7C59] hover:bg-[#4A7C59]/90 text-foreground border-0 shadow-sm cursor-pointer"
                >
                  Create {previewRooms.filter(r => !r.isExcluded).length} Rooms
                </Button>
              </div>
            </div>
          )}

          {sortedFloors.length === 0 ? (
            <div className="bg-foreground border border-border/50 rounded-card p-12 text-center flex flex-col items-center justify-center gap-3">
              <Database className="size-10 text-muted" />
              <h4 className="font-display text-h3 text-secondary font-bold">No Rooms Registered</h4>
              <p className="text-xs text-muted max-w-sm">
                There are currently no rooms generated in the system. Use the generator form on the left to initialize your room configuration.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-6">
              {sortedFloors.map((floorNum) => (
                <FloorPanel
                  key={floorNum}
                  floorNum={floorNum}
                  rooms={roomsByFloor[floorNum] || []}
                  clearingFloor={clearingFloor}
                  isSubmitting={isSubmitting}
                  deletingRoomId={deletingRoomId}
                  onClearRequest={handleClearRequest}
                  onClearConfirm={handleClearFloor}
                  onClearCancel={() => state.setClearingFloor(null)}
                  onDeleteRequest={handleDeleteRequest}
                  onDeleteConfirm={handleDeleteRoom}
                  onDeleteCancel={() => state.setDeletingRoomId(null)}
                  onToggleExclude={handleToggleExclude}
                  onCycleRoomType={handleCycleRoomType}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function useRoomsBuilderState(initialRooms: RoomRow[], roomTypes: RoomTypeRow[]) {
  const router = useRouter();
  const queryClient = useQueryClient();

  // Generator form state
  const [floor, setFloor] = useState<number>(1);
  const [generationType, setGenerationType] = useState<"range" | "list">("range");
  const [startRoom, setStartRoom] = useState<string>("");
  const [endRoom, setEndRoom] = useState<string>("");
  const [roomList, setRoomList] = useState<string>("");
  const [parity, setParity] = useState<"all" | "odd" | "even" | "auto_parity">("auto_parity");
  const [roomTypeId, setRoomTypeId] = useState<string>(roomTypes[0]?.id || "");

  // Notification states
  const [error, setError] = useState<string>("");
  const [success, setSuccess] = useState<{
    createdCount: number;
    createdRooms: string[];
    skipped: string[];
  } | null>(null);

  // Interaction/busy states
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [deletingRoomId, setDeletingRoomId] = useState<string | null>(null);
  const [clearingFloor, setClearingFloor] = useState<number | null>(null);

  // Wizard Mode states
  const [generatorMode, setGeneratorMode] = useState<"single" | "wizard">("single");
  const [startFloor, setStartFloor] = useState<number>(1);
  const [endFloor, setEndFloor] = useState<number>(3);
  const [roomsPerFloor, setRoomsPerFloor] = useState<number>(10);
  const [numberingStyle, setNumberingStyle] = useState<"standard" | "padded">("standard");
  const [mixedTypes, setMixedTypes] = useState<boolean>(false);
  const [blocks, setBlocks] = useState<Array<{ id: string; roomTypeId: string; count: number }>>(() => [
    { id: crypto.randomUUID(), roomTypeId: roomTypes[0]?.id || "", count: 5 }
  ]);

  // Preview Mode states
  const [isPreviewMode, setIsPreviewMode] = useState<boolean>(false);
  const [previewRooms, setPreviewRooms] = useState<Array<{
    roomNumber: string;
    floor: number;
    roomTypeId: string;
    isPreview: true;
    isExcluded: boolean;
  }>>([]);

  const generatePreview = () => {
    setError("");
    setSuccess(null);

    if (startFloor > endFloor) {
      setError("Start Floor must be less than or equal to End Floor.");
      return;
    }

    if (generatorMode === "wizard" && mixedTypes) {
      const invalidBlock = blocks.some(b => !b.roomTypeId || b.count <= 0);
      if (invalidBlock) {
        setError("Please configure valid room types and counts for all blocks.");
        return;
      }
    }

    const generated: typeof previewRooms = [];

    for (let f = startFloor; f <= endFloor; f++) {
      const candidates: string[] = [];
      const base = numberingStyle === "standard" ? f * 100 : f * 1000;
      
      let candidateNum = base + 1;
      let securityCounter = 0;
      
      while (candidates.length < roomsPerFloor && securityCounter < 1000) {
        securityCounter++;
        const isOdd = candidateNum % 2 === 1;
        let meetsParity = false;
        
        if (parity === "all") meetsParity = true;
        else if (parity === "odd") meetsParity = isOdd;
        else if (parity === "even") meetsParity = !isOdd;
        else if (parity === "auto_parity") {
          const isFloorOdd = f % 2 === 1;
          meetsParity = isFloorOdd ? isOdd : !isOdd;
        }

        if (meetsParity) {
          candidates.push(String(candidateNum));
        }
        candidateNum++;
      }

      // Assign room types sequentially based on blocks
      let currentBlockIdx = 0;
      let currentBlockCount = 0;

      candidates.forEach((rNum) => {
        let selectedRoomTypeId = "";
        if (mixedTypes && blocks.length > 0) {
          const currentBlock = blocks[currentBlockIdx];
          selectedRoomTypeId = currentBlock.roomTypeId;
          currentBlockCount++;
          if (currentBlockCount >= currentBlock.count) {
            currentBlockIdx = (currentBlockIdx + 1) % blocks.length;
            currentBlockCount = 0;
          }
        } else {
          selectedRoomTypeId = roomTypeId;
        }

        generated.push({
          roomNumber: rNum,
          floor: f,
          roomTypeId: selectedRoomTypeId,
          isPreview: true,
          isExcluded: false,
        });
      });
    }

    setPreviewRooms(generated);
    setIsPreviewMode(true);
  };

  const handleCancelPreview = () => {
    setIsPreviewMode(false);
    setPreviewRooms([]);
  };

  const handleSaveWizard = async () => {
    setError("");
    setSuccess(null);
    setIsSubmitting(true);

    const activeAllocations = previewRooms.reduce<Array<{ roomNumber: string; floor: number; roomTypeId: string }>>((acc, r) => {
      if (!r.isExcluded) {
        acc.push({
          roomNumber: r.roomNumber,
          floor: r.floor,
          roomTypeId: r.roomTypeId,
        });
      }
      return acc;
    }, []);

    if (activeAllocations.length === 0) {
      setError("No rooms are selected to be generated.");
      setIsSubmitting(false);
      return;
    }

    try {
      const res = await bulkGenerateRoomsAction({
        parity,
        customAllocations: activeAllocations,
        generationType: "range",
      });

      if ("error" in res && res.error) {
        setError(res.error.message);
      } else if ("data" in res && res.data) {
        const { createdCount, createdRooms, skipped } = res.data;
        setSuccess({ createdCount, createdRooms, skipped });
        setIsPreviewMode(false);
        setPreviewRooms([]);
        queryClient.invalidateQueries({ queryKey: ["rooms"] });
        router.refresh();
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCycleRoomType = (roomNumber: string) => {
    setPreviewRooms((prev) =>
      prev.map((r) => {
        if (r.roomNumber !== roomNumber) return r;
        const currentIdx = roomTypes.findIndex((t) => t.id === r.roomTypeId);
        const nextIdx = (currentIdx + 1) % roomTypes.length;
        return { ...r, roomTypeId: roomTypes[nextIdx]?.id || r.roomTypeId };
      })
    );
  };

  const handleToggleExclude = (roomNumber: string) => {
    setPreviewRooms((prev) =>
      prev.map((r) => {
        if (r.roomNumber !== roomNumber) return r;
        return { ...r, isExcluded: !r.isExcluded };
      })
    );
  };

  // Group rooms by floor for the visualizer
  const roomsByFloor: Record<number, any[]> = {};
  // 1. Add existing database rooms
  initialRooms.forEach((room) => {
    if (!roomsByFloor[room.floor]) {
      roomsByFloor[room.floor] = [];
    }
    roomsByFloor[room.floor].push({ ...room, isPreview: false });
  });

  // 2. Add preview rooms if preview mode is active
  if (isPreviewMode) {
    previewRooms.forEach((pRoom) => {
      if (!roomsByFloor[pRoom.floor]) {
        roomsByFloor[pRoom.floor] = [];
      }
      // Check if room number already exists to avoid duplicates
      const exists = initialRooms.some((r) => r.roomNumber === pRoom.roomNumber);
      if (!exists) {
        // Find matching room type details if available
        const rType = roomTypes.find((t) => t.id === pRoom.roomTypeId);
        roomsByFloor[pRoom.floor].push({
          ...pRoom,
          roomType: rType ? { name: rType.name } : null,
        });
      }
    });
  }

  // Sort floors descending (top floor first, common in hotels)
  const sortedFloors = Object.keys(roomsByFloor)
    .map(Number)
    .sort((a, b) => b - a);

  // Form submit handler
  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess(null);

    if (!roomTypeId) {
      setError("Please select a room type first.");
      return;
    }

    setIsSubmitting(true);

    try {
      const input = {
        floor,
        generationType,
        startRoom: generationType === "range" ? Number(startRoom) : null,
        endRoom: generationType === "range" ? Number(endRoom) : null,
        roomList: generationType === "list" ? roomList : null,
        parity,
        roomTypeId,
      };

      const res = await bulkGenerateRoomsAction(input);

      if ("error" in res && res.error) {
        setError(res.error.message);
      } else if ("data" in res && res.data) {
        const { createdCount, createdRooms, skipped } = res.data;
        setSuccess({ createdCount, createdRooms, skipped });

        // Clear fields on success
        if (generationType === "range") {
          setStartRoom("");
          setEndRoom("");
        } else {
          setRoomList("");
        }

        // Invalidate React Query cache for room matrix page
        queryClient.invalidateQueries({ queryKey: ["rooms"] });
        router.refresh();
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Individual room deletion handler
  const handleDeleteRoom = async (roomId: string) => {
    setError("");
    setSuccess(null);
    setIsSubmitting(true);

    try {
      const res = await deleteRoomAction(roomId);

      if ("error" in res && res.error) {
        setError(res.error.message);
      } else {
        setDeletingRoomId(null);
        queryClient.invalidateQueries({ queryKey: ["rooms"] });
        router.refresh();
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteRequest = (roomId: string) => {
    setDeletingRoomId(roomId);
    setError("");
    setSuccess(null);
  };

  // Clear floor handler
  const handleClearFloor = async (floorNum: number) => {
    setError("");
    setSuccess(null);
    setIsSubmitting(true);

    try {
      const res = await clearFloorAction(floorNum);

      if ("error" in res && res.error) {
        setError(res.error.message);
      } else {
        setClearingFloor(null);
        queryClient.invalidateQueries({ queryKey: ["rooms"] });
        router.refresh();
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClearRequest = (floorNum: number) => {
    setClearingFloor(floorNum);
    setError("");
    setSuccess(null);
  };

  return {
    floor, setFloor,
    generationType, setGenerationType,
    startRoom, setStartRoom,
    endRoom, setEndRoom,
    roomList, setRoomList,
    parity, setParity,
    roomTypeId, setRoomTypeId,
    error, success,
    isSubmitting,
    deletingRoomId, setDeletingRoomId,
    clearingFloor, setClearingFloor,
    generatorMode, setGeneratorMode,
    startFloor, setStartFloor,
    endFloor, setEndFloor,
    roomsPerFloor, setRoomsPerFloor,
    numberingStyle, setNumberingStyle,
    mixedTypes, setMixedTypes,
    blocks, setBlocks,
    isPreviewMode, previewRooms,
    generatePreview, handleCancelPreview, handleSaveWizard,
    handleCycleRoomType, handleToggleExclude,
    roomsByFloor, sortedFloors,
    handleGenerate,
    handleDeleteRoom, handleDeleteRequest,
    handleClearFloor, handleClearRequest
  };
}
