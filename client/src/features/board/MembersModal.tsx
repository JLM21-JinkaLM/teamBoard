import { Crown, LogOut, Mail, UserMinus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { useAppSelector } from '@/app/hooks';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Modal } from '@/components/ui/Modal';
import { errorMessage } from '@/lib/utils';
import { useAddMemberMutation, useRemoveMemberMutation, useUpdateMemberRoleMutation } from '@/services/api';
import type { Board, Role } from '@/types';

interface Props {
  open: boolean;
  onClose: () => void;
  board: Board;
  myRole: Role;
}

export function MembersModal({ open, onClose, board, myRole }: Props) {
  const me = useAppSelector((s) => s.auth.user);
  const online = useAppSelector((s) => s.ui.onlineUsers);
  const onlineIds = new Set(online.map((u) => u.id));
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>('member');
  const [confirm, setConfirm] = useState<{ userId: string; name: string; self: boolean } | null>(null);

  const [addMember, { isLoading: adding }] = useAddMemberMutation();
  const [updateRole] = useUpdateMemberRoleMutation();
  const [removeMember, { isLoading: removing }] = useRemoveMemberMutation();

  const isAdmin = myRole === 'admin';

  const invite = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await addMember({ boardId: board.id, email: email.trim(), role }).unwrap();
      toast.success('Member added');
      setEmail('');
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const changeRole = async (userId: string, newRole: Role) => {
    try {
      await updateRole({ boardId: board.id, userId, role: newRole }).unwrap();
      toast.success('Role updated');
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const confirmRemove = async () => {
    if (!confirm) return;
    try {
      await removeMember({ boardId: board.id, userId: confirm.userId }).unwrap();
      if (confirm.self) {
        toast.success('You left the board');
        navigate('/', { replace: true });
      } else {
        toast.success(`${confirm.name} was removed`);
      }
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setConfirm(null);
    }
  };

  return (
    <>
      <Modal open={open} onClose={onClose} title="Board members" description={`${board.members.length} people can see and edit this board.`} size="lg">
        {isAdmin && (
          <form onSubmit={invite} className="mb-6 flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                required
                className="input pl-9"
                placeholder="teammate@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-label="Email to invite"
              />
            </div>
            <select className="input sm:w-32" value={role} onChange={(e) => setRole(e.target.value as Role)} aria-label="Role">
              <option value="member">Member</option>
              <option value="admin">Admin</option>
            </select>
            <Button type="submit" loading={adding} disabled={!email.trim()}>
              Invite
            </Button>
          </form>
        )}

        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {board.members.map(({ user, role: memberRole }) => {
            const isOwner = board.owner === user.id;
            const isMe = user.id === me?.id;
            return (
              <li key={user.id} className="flex items-center gap-3 py-3">
                <Avatar user={user} size="lg" online={onlineIds.has(user.id)} />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 truncate text-sm font-semibold text-slate-900 dark:text-white">
                    {user.name}
                    {isMe && <span className="text-xs font-normal text-slate-400">(you)</span>}
                    {isOwner && <Crown className="h-3.5 w-3.5 text-amber-500" aria-label="Owner" />}
                  </p>
                  <p className="truncate text-xs text-slate-500">{user.email}</p>
                </div>

                {isAdmin && !isOwner ? (
                  <select
                    className="input h-8 w-28 py-0 text-xs"
                    value={memberRole}
                    onChange={(e) => changeRole(user.id, e.target.value as Role)}
                    aria-label={`Role for ${user.name}`}
                  >
                    <option value="member">Member</option>
                    <option value="admin">Admin</option>
                  </select>
                ) : (
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold capitalize text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {isOwner ? 'Owner' : memberRole}
                  </span>
                )}

                {!isOwner && (isAdmin || isMe) && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setConfirm({ userId: user.id, name: user.name, self: isMe })}
                    aria-label={isMe ? 'Leave board' : `Remove ${user.name}`}
                    title={isMe ? 'Leave board' : 'Remove from board'}
                  >
                    {isMe ? <LogOut className="h-4 w-4" /> : <UserMinus className="h-4 w-4" />}
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
        {!isAdmin && <p className="mt-4 text-xs text-slate-500">Only board admins can invite or remove people.</p>}
      </Modal>

      <ConfirmDialog
        open={Boolean(confirm)}
        title={confirm?.self ? 'Leave this board?' : `Remove ${confirm?.name}?`}
        message={confirm?.self ? 'You will lose access until an admin invites you again.' : 'They will lose access and be unassigned from all tasks.'}
        confirmLabel={confirm?.self ? 'Leave board' : 'Remove'}
        loading={removing}
        onCancel={() => setConfirm(null)}
        onConfirm={confirmRemove}
      />
    </>
  );
}
