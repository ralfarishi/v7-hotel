"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { InfoCircle, User, Trash, Edit, Plus } from "iconoir-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { updateEmployee, deleteEmployee, createEmployee } from "@/actions/employees";

export type ProfileRow = {
  id: string;
  fullName: string;
  role: "admin" | "receptionist" | "housekeeping";
  createdAt: string;
};

type UserManagementClientProps = {
  employees: ProfileRow[];
  currentUserId: string;
};

export function UserManagementClient({ employees, currentUserId }: UserManagementClientProps) {
  const router = useRouter();

  const [editingProfile, setEditingProfile] = useState<ProfileRow | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const handleOpenEdit = (emp: ProfileRow) => {
    setIsAdding(false);
    setError("");
    setEditingProfile(emp);
  };

  const handleOpenAdd = () => {
    setEditingProfile(null);
    setError("");
    setIsAdding(true);
  };

  const handleDelete = async (profileId: string) => {
    setError("");
    setIsSubmitting(true);
    try {
      const res = await deleteEmployee({ id: profileId });
      if ("error" in res && res.error) {
        setError(res.error.message);
      } else {
        setDeleteConfirmId(null);
        router.refresh();
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full">
      {error && (
        <div className="bg-danger text-foreground p-4 rounded-card text-xs font-bold flex items-center gap-2 shadow-sm">
          <InfoCircle className="size-4 shrink-0 text-foreground" />
          {error}
        </div>
      )}

      {isAdding && (
        <AddUserForm 
          onClose={() => setIsAdding(false)}
          onSuccess={() => {
            setIsAdding(false);
            router.refresh();
          }}
          onError={setError}
        />
      )}

      {editingProfile && (
        <EditUserForm 
          profile={editingProfile}
          onClose={() => setEditingProfile(null)}
          onSuccess={() => {
            setEditingProfile(null);
            router.refresh();
          }}
          onError={setError}
        />
      )}

      <UsersTable 
        employees={employees}
        currentUserId={currentUserId}
        deleteConfirmId={deleteConfirmId}
        isSubmitting={isSubmitting}
        onOpenAdd={handleOpenAdd}
        onOpenEdit={handleOpenEdit}
        onDelete={handleDelete}
        onSetDeleteConfirmId={setDeleteConfirmId}
      />
    </div>
  );
}

function AddUserForm({ onClose, onSuccess, onError }: { onClose: () => void, onSuccess: () => void, onError: (err: string) => void }) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"admin" | "receptionist" | "housekeeping">("receptionist");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    onError("");
    setIsSubmitting(true);

    try {
      const res = await createEmployee({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        role,
      });

      if ("error" in res && res.error) {
        onError(res.error.message);
      } else {
        onSuccess();
      }
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : "An unexpected error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-foreground border border-border/60 p-6 rounded-card shadow-card flex flex-col gap-4">
      <h3 className="text-xs uppercase tracking-widest text-primary font-bold border-b border-border/20 pb-2 flex items-center gap-2">
        <Plus className="size-4" /> Add New User
      </h3>
      <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="field-add-name" className="text-xs uppercase tracking-widest text-muted font-bold">Full Name</label>
          <input id="field-add-name"
            type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)}
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="field-add-email" className="text-xs uppercase tracking-widest text-muted font-bold">Login Email</label>
          <input id="field-add-email"
            type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="field-add-password" className="text-xs uppercase tracking-widest text-muted font-bold">Initial Password</label>
          <input id="field-add-password"
            type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)}
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="field-add-role" className="text-xs uppercase tracking-widest text-muted font-bold">Role Gating</label>
          <select id="field-add-role"
            value={role} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setRole(e.target.value as "admin" | "receptionist" | "housekeeping")}
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
          >
            <option value="admin">Admin (Full Access)</option>
            <option value="receptionist">Receptionist (Operations)</option>
            <option value="housekeeping">Housekeeping (Dirty rooms list only)</option>
          </select>
        </div>
        <div className="flex items-center justify-end gap-3 sm:col-span-2 border-t border-border/20 pt-4 mt-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="default" disabled={isSubmitting}>
            {isSubmitting ? "Creating..." : "Create User"}
          </Button>
        </div>
      </form>
    </div>
  );
}

function EditUserForm({ profile, onClose, onSuccess, onError }: { profile: ProfileRow, onClose: () => void, onSuccess: () => void, onError: (err: string) => void }) {
  const [fullName, setFullName] = useState(profile.fullName);
  const [role, setRole] = useState(profile.role);
  const [editPassword, setEditPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    onError("");
    setIsSubmitting(true);

    try {
      const res = await updateEmployee({
        id: profile.id,
        fullName: fullName.trim(),
        role,
        password: editPassword,
      });

      if ("error" in res && res.error) {
        onError(res.error.message);
      } else {
        onSuccess();
      }
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : "An unexpected error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-foreground border border-border/60 p-6 rounded-card shadow-card flex flex-col gap-4">
      <h3 className="text-xs uppercase tracking-widest text-primary font-bold border-b border-border/20 pb-2">
        Edit Employee: {profile.fullName}
      </h3>
      <form onSubmit={handleUpdate} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="field-edit-name" className="text-xs uppercase tracking-widest text-muted font-bold">Full Name</label>
          <input id="field-edit-name"
            type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)}
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="field-edit-role" className="text-xs uppercase tracking-widest text-muted font-bold">Role Gating</label>
          <select id="field-edit-role"
            value={role} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setRole(e.target.value as "admin" | "receptionist" | "housekeeping")}
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
          >
            <option value="admin">Admin (Full Access)</option>
            <option value="receptionist">Receptionist (Operations)</option>
            <option value="housekeeping">Housekeeping (Dirty rooms list only)</option>
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="field-edit-password" className="text-xs uppercase tracking-widest text-muted font-bold">New Password</label>
          <input id="field-edit-password"
            type="password" placeholder="Leave blank to keep unchanged" minLength={6} value={editPassword} onChange={(e) => setEditPassword(e.target.value)}
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
          />
        </div>
        <div className="flex items-center justify-end gap-3 sm:col-span-2 border-t border-border/20 pt-4 mt-2">
          <Button type="button" variant="outline" onClick={onClose}>Dismiss</Button>
          <Button type="submit" variant="default" disabled={isSubmitting}>
            {isSubmitting ? "Updating..." : "Save Profile Details"}
          </Button>
        </div>
      </form>
    </div>
  );
}

function UsersTable({ employees, currentUserId, deleteConfirmId, isSubmitting, onOpenAdd, onOpenEdit, onDelete, onSetDeleteConfirmId }: any) {
  return (
    <div className="border border-border/65 rounded-card overflow-hidden bg-foreground shadow-card flex flex-col">
      <div className="p-4 flex items-center justify-between border-b border-border/30 bg-surface/25">
        <span className="text-xs font-bold uppercase tracking-widest text-secondary">Registered Users</span>
        <Button type="button" variant="default" size="sm" onClick={onOpenAdd} className="h-8 text-[10px] font-bold flex items-center gap-1.5">
          <Plus className="size-3.5" /> Add User
        </Button>
      </div>
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-border/30 text-[10px] uppercase font-bold tracking-widest text-muted">
            <th className="px-6 py-4">Name</th>
            <th className="px-6 py-4">System Role</th>
            <th className="px-6 py-4">Created Date</th>
            <th className="px-6 py-4 text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {employees.map((emp: ProfileRow) => {
            const isSelf = emp.id === currentUserId;
            const isConfirmingDelete = deleteConfirmId === emp.id;

            return (
              <tr key={emp.id} className="border-b border-border/10 hover:bg-surface/5 transition-colors text-sm text-secondary font-medium">
                <td className="px-6 py-4 font-semibold flex items-center gap-2">
                  <span>{emp.fullName}</span>
                  {isSelf && (
                    <span className="text-[9px] uppercase tracking-wider font-bold bg-primary/10 text-primary border border-primary/20 px-1.5 py-0.5 rounded-badge">
                      You
                    </span>
                  )}
                </td>
                <td className="px-6 py-4">
                  <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-badge border border-border/25 bg-surface/20">
                    {emp.role}
                  </span>
                </td>
                <td className="px-6 py-4 text-muted text-xs">
                  {format(new Date(emp.createdAt), "MMM d, yyyy")}
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="flex items-center justify-end gap-2">
                    {!isConfirmingDelete ? (
                      <>
                        <Button variant="outline" size="xs" onClick={() => onOpenEdit(emp)} className="h-8 font-bold text-[10px] flex items-center gap-1">
                          <Edit className="size-3.5" /> Edit
                        </Button>
                        {!isSelf && (
                          <Button variant="outline" size="xs" onClick={() => onSetDeleteConfirmId(emp.id)} className="h-8 font-bold text-[10px] text-danger border-danger/30 hover:bg-danger/5 hover:text-danger flex items-center gap-1">
                            <Trash className="size-3.5" /> Delete
                          </Button>
                        )}
                      </>
                    ) : (
                      <>
                        <span className="text-[10px] font-bold text-danger uppercase tracking-wider mr-2">Confirm?</span>
                        <Button variant="outline" size="xs" onClick={() => onSetDeleteConfirmId(null)} className="h-8 font-bold text-[10px]">
                          Cancel
                        </Button>
                        <Button variant="default" size="xs" onClick={() => onDelete(emp.id)} disabled={isSubmitting} className="h-8 font-bold text-[10px] bg-danger hover:bg-danger/90 text-white">
                          Yes, Delete
                        </Button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
          {employees.length === 0 && (
            <tr>
              <td colSpan={4} className="px-6 py-8 text-center text-sm text-muted">
                No users found.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
