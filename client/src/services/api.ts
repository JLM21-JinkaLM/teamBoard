import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react';
import toast from 'react-hot-toast';
import type { RootState } from '@/app/store';
import { loggedOut } from '@/features/auth/authSlice';
import { API_URL } from '@/lib/config';
import { errorMessage } from '@/lib/utils';
import { getSocketId } from '@/services/socket';
import type { Activity, AuthResponse, Board, BoardDetail, Column, Role, Task, TaskPatch, User } from '@/types';

const rawBaseQuery = fetchBaseQuery({
  baseUrl: `${API_URL}/api`,
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as RootState).auth.token;
    if (token) headers.set('Authorization', `Bearer ${token}`);
    // Lets the server skip echoing our own changes back to us over the socket.
    const socketId = getSocketId();
    if (socketId) headers.set('X-Socket-Id', socketId);
    return headers;
  },
});

/** Signs the user out when the token is rejected (expired or revoked). */
const baseQuery: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (args, api, extra) => {
  const result = await rawBaseQuery(args, api, extra);
  const url = typeof args === 'string' ? args : args.url;
  if (result.error?.status === 401 && !url.startsWith('/auth/login') && !url.startsWith('/auth/register')) {
    api.dispatch(loggedOut());
  }
  return result;
};

export const api = createApi({
  reducerPath: 'api',
  baseQuery,
  tagTypes: ['Boards', 'Board', 'Activity'],
  refetchOnReconnect: true,
  endpoints: (build) => ({
    /* ------------------------------ Auth ------------------------------ */
    login: build.mutation<AuthResponse, { email: string; password: string }>({
      query: (body) => ({ url: '/auth/login', method: 'POST', body }),
    }),
    register: build.mutation<AuthResponse, { name: string; email: string; password: string }>({
      query: (body) => ({ url: '/auth/register', method: 'POST', body }),
    }),
    me: build.query<User, void>({
      query: () => '/auth/me',
      transformResponse: (res: { user: User }) => res.user,
    }),

    /* ------------------------------ Boards ------------------------------ */
    getBoards: build.query<Board[], void>({
      query: () => '/boards',
      transformResponse: (res: { boards: Board[] }) => res.boards,
      providesTags: ['Boards'],
    }),
    createBoard: build.mutation<Board, { title: string; description?: string; color?: string }>({
      query: (body) => ({ url: '/boards', method: 'POST', body }),
      transformResponse: (res: { board: Board }) => res.board,
      invalidatesTags: ['Boards'],
    }),
    getBoard: build.query<BoardDetail, string>({
      query: (id) => `/boards/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'Board', id }],
    }),
    updateBoard: build.mutation<Board, { id: string; title?: string; description?: string; color?: string }>({
      query: ({ id, ...body }) => ({ url: `/boards/${id}`, method: 'PATCH', body }),
      transformResponse: (res: { board: Board }) => res.board,
      async onQueryStarted({ id, ...patch }, { dispatch, queryFulfilled }) {
        const undo = dispatch(
          api.util.updateQueryData('getBoard', id, (draft) => {
            Object.assign(draft.board, patch);
          }),
        );
        try {
          await queryFulfilled;
          dispatch(api.util.invalidateTags(['Boards']));
        } catch (err) {
          undo.undo();
          toast.error(errorMessage((err as { error?: unknown }).error));
        }
      },
    }),
    deleteBoard: build.mutation<void, string>({
      query: (id) => ({ url: `/boards/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Boards'],
    }),

    /* ------------------------------ Members ------------------------------ */
    addMember: build.mutation<Board, { boardId: string; email: string; role: Role }>({
      query: ({ boardId, ...body }) => ({ url: `/boards/${boardId}/members`, method: 'POST', body }),
      transformResponse: (res: { board: Board }) => res.board,
      async onQueryStarted({ boardId }, { dispatch, queryFulfilled }) {
        const { data } = await queryFulfilled;
        dispatch(setBoardInCache(boardId, data));
      },
    }),
    updateMemberRole: build.mutation<Board, { boardId: string; userId: string; role: Role }>({
      query: ({ boardId, userId, role }) => ({ url: `/boards/${boardId}/members/${userId}`, method: 'PATCH', body: { role } }),
      transformResponse: (res: { board: Board }) => res.board,
      async onQueryStarted({ boardId }, { dispatch, queryFulfilled }) {
        const { data } = await queryFulfilled;
        dispatch(setBoardInCache(boardId, data));
      },
    }),
    removeMember: build.mutation<Board, { boardId: string; userId: string }>({
      query: ({ boardId, userId }) => ({ url: `/boards/${boardId}/members/${userId}`, method: 'DELETE' }),
      transformResponse: (res: { board: Board }) => res.board,
      invalidatesTags: ['Boards'],
      async onQueryStarted({ boardId, userId }, { dispatch, queryFulfilled }) {
        const { data } = await queryFulfilled;
        dispatch(setBoardInCache(boardId, data));
        dispatch(
          api.util.updateQueryData('getBoard', boardId, (draft) => {
            for (const t of draft.tasks) t.assignees = t.assignees.filter((a) => a.id !== userId);
          }),
        );
      },
    }),

    /* ------------------------------ Activity ------------------------------ */
    getActivity: build.query<Activity[], string>({
      query: (boardId) => `/boards/${boardId}/activity`,
      transformResponse: (res: { activity: Activity[] }) => res.activity,
      providesTags: (_r, _e, id) => [{ type: 'Activity', id }],
    }),

    /* ------------------------------ Columns ------------------------------ */
    createColumn: build.mutation<Column, { boardId: string; title: string }>({
      query: ({ boardId, title }) => ({ url: `/boards/${boardId}/columns`, method: 'POST', body: { title } }),
      transformResponse: (res: { column: Column }) => res.column,
      async onQueryStarted({ boardId }, { dispatch, queryFulfilled }) {
        const { data } = await queryFulfilled;
        dispatch(api.util.updateQueryData('getBoard', boardId, (draft) => upsertById(draft.columns, data)));
      },
    }),
    updateColumn: build.mutation<Column, { id: string; boardId: string; title?: string; position?: number }>({
      query: ({ id, boardId: _boardId, ...body }) => ({ url: `/columns/${id}`, method: 'PATCH', body }),
      transformResponse: (res: { column: Column }) => res.column,
      async onQueryStarted({ id, boardId, ...patch }, { dispatch, queryFulfilled }) {
        const undo = dispatch(
          api.util.updateQueryData('getBoard', boardId, (draft) => {
            const col = draft.columns.find((c) => c.id === id);
            if (col) Object.assign(col, patch);
            draft.columns.sort((a, b) => a.position - b.position);
          }),
        );
        try {
          await queryFulfilled;
        } catch (err) {
          undo.undo();
          toast.error(errorMessage((err as { error?: unknown }).error));
        }
      },
    }),
    deleteColumn: build.mutation<void, { id: string; boardId: string }>({
      query: ({ id }) => ({ url: `/columns/${id}`, method: 'DELETE' }),
      async onQueryStarted({ id, boardId }, { dispatch, queryFulfilled }) {
        const undo = dispatch(
          api.util.updateQueryData('getBoard', boardId, (draft) => {
            draft.columns = draft.columns.filter((c) => c.id !== id);
            draft.tasks = draft.tasks.filter((t) => t.column !== id);
          }),
        );
        try {
          await queryFulfilled;
        } catch (err) {
          undo.undo();
          toast.error(errorMessage((err as { error?: unknown }).error));
        }
      },
    }),

    /* ------------------------------ Tasks ------------------------------ */
    createTask: build.mutation<Task, { boardId: string; columnId: string; title: string } & Omit<TaskPatch, 'columnId' | 'position'>>({
      query: ({ boardId, ...body }) => ({ url: `/boards/${boardId}/tasks`, method: 'POST', body }),
      transformResponse: (res: { task: Task }) => res.task,
      async onQueryStarted({ boardId }, { dispatch, queryFulfilled }) {
        const { data } = await queryFulfilled;
        dispatch(api.util.updateQueryData('getBoard', boardId, (draft) => upsertTask(draft, data)));
      },
    }),
    updateTask: build.mutation<Task, { id: string; boardId: string; patch: TaskPatch }>({
      query: ({ id, patch }) => ({ url: `/tasks/${id}`, method: 'PATCH', body: patch }),
      transformResponse: (res: { task: Task }) => res.task,
      // Optimistic update: the card moves instantly and snaps back if the server refuses.
      async onQueryStarted({ id, boardId, patch }, { dispatch, queryFulfilled }) {
        const undo = dispatch(
          api.util.updateQueryData('getBoard', boardId, (draft) => {
            const task = draft.tasks.find((t) => t.id === id);
            if (!task) return;
            const { columnId, assignees, ...rest } = patch;
            Object.assign(task, rest);
            if (columnId) task.column = columnId;
            if (assignees) {
              const byId = new Map(draft.board.members.map((m) => [m.user.id, m.user]));
              task.assignees = assignees.map((uid) => byId.get(uid)).filter((u): u is User => Boolean(u));
            }
            draft.tasks.sort((a, b) => a.position - b.position);
          }),
        );
        try {
          const { data } = await queryFulfilled;
          dispatch(api.util.updateQueryData('getBoard', boardId, (draft) => upsertTask(draft, data)));
        } catch (err) {
          undo.undo();
          toast.error(errorMessage((err as { error?: unknown }).error, 'Could not save the task'));
        }
      },
    }),
    deleteTask: build.mutation<void, { id: string; boardId: string }>({
      query: ({ id }) => ({ url: `/tasks/${id}`, method: 'DELETE' }),
      async onQueryStarted({ id, boardId }, { dispatch, queryFulfilled }) {
        const undo = dispatch(
          api.util.updateQueryData('getBoard', boardId, (draft) => {
            draft.tasks = draft.tasks.filter((t) => t.id !== id);
          }),
        );
        try {
          await queryFulfilled;
        } catch (err) {
          undo.undo();
          toast.error(errorMessage((err as { error?: unknown }).error));
        }
      },
    }),
  }),
});

/* ------------------------------ Cache helpers ------------------------------ */

export function upsertById<T extends { id: string; position: number }>(list: T[], item: T): void {
  const i = list.findIndex((x) => x.id === item.id);
  if (i === -1) list.push(item);
  else list[i] = item;
  list.sort((a, b) => a.position - b.position);
}

export function upsertTask(draft: BoardDetail, task: Task): void {
  upsertById(draft.tasks, task);
}

export function setBoardInCache(boardId: string, board: Board) {
  return api.util.updateQueryData('getBoard', boardId, (draft) => {
    draft.board = { ...draft.board, ...board };
  });
}

export const {
  useLoginMutation,
  useRegisterMutation,
  useMeQuery,
  useGetBoardsQuery,
  useCreateBoardMutation,
  useGetBoardQuery,
  useUpdateBoardMutation,
  useDeleteBoardMutation,
  useAddMemberMutation,
  useUpdateMemberRoleMutation,
  useRemoveMemberMutation,
  useGetActivityQuery,
  useCreateColumnMutation,
  useUpdateColumnMutation,
  useDeleteColumnMutation,
  useCreateTaskMutation,
  useUpdateTaskMutation,
  useDeleteTaskMutation,
} = api;
