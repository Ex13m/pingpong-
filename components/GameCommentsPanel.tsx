import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Crown,
  LogIn,
  MessageSquare,
  Reply,
  Send,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  deleteGameComment,
  isAdminUser,
  postGameComment,
  replyToGameCommentAsBoss,
  subscribeGameComments,
} from '../services/firebase';
import { GameComment, ModernDesignConfig, VisualTheme } from '../types';
import { AtariCaptcha3D } from './AtariCaptcha3D';
import { PlayerAvatar } from './PlayerAvatar';

interface GameCommentsPanelProps {
  gameId: string;
  gameTitle: string;
  user: User | null;
  callsign: string;
  playerAvatar: string;
  theme: VisualTheme;
  modernDesign: ModernDesignConfig;
  captchaVerified: boolean;
  onCaptchaVerified: (token: string) => void;
  onRequestSignIn: () => void;
}

function formatCommentTime(ts: GameComment['createdAt']): string {
  const ms = ts?.toMillis?.();
  if (!ms) return 'только что';
  try {
    return new Date(ms).toLocaleString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export const GameCommentsPanel: React.FC<GameCommentsPanelProps> = ({
  gameId,
  gameTitle,
  user,
  callsign,
  playerAvatar,
  theme,
  modernDesign,
  captchaVerified,
  onCaptchaVerified,
  onRequestSignIn,
}) => {
  const isAtari = theme === 'atari';
  const isBoss = isAdminUser(user);

  const [comments, setComments] = useState<GameComment[]>([]);
  const [draft, setDraft] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [replyingId, setReplyingId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [replySaving, setReplySaving] = useState(false);

  useEffect(() => {
    setReplyingId(null);
    setReplyDraft('');
    setErrorMsg('');
    const unsub = subscribeGameComments(
      gameId,
      (list) => setComments(list),
      () => {
        // Non-fatal snapshot error handled inside subscribeGameComments
      }
    );
    return () => unsub();
  }, [gameId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !user.emailVerified || submitting) return;
    if (!captchaVerified && !isBoss) {
      setErrorMsg('Сначала пройдите псевдо-3D Atari проверку личности выше.');
      return;
    }
    const trimmed = draft.trim();
    if (trimmed.length < 2) {
      setErrorMsg('Напишите хотя бы пару символов.');
      return;
    }
    setSubmitting(true);
    setErrorMsg('');
    try {
      await postGameComment(user, {
        gameId,
        authorName: callsign,
        authorAvatar: playerAvatar,
        text: trimmed,
      });
      setDraft('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Не удалось отправить комментарий.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveBossReply = async (commentId: string) => {
    if (!user || !isBoss || replySaving) return;
    const trimmed = replyDraft.trim();
    if (!trimmed) return;
    setReplySaving(true);
    setErrorMsg('');
    try {
      await replyToGameCommentAsBoss(user, commentId, trimmed);
      setReplyingId(null);
      setReplyDraft('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Не удалось сохранить ответ.');
    } finally {
      setReplySaving(false);
    }
  };

  const handleDelete = async (commentId: string) => {
    try {
      await deleteGameComment(commentId);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Не удалось удалить комментарий.');
    }
  };

  return (
    <section
      className={`w-full border p-4 sm:p-5 space-y-4 ${
        isAtari
          ? 'bg-[#17120d]/92 border-[#523e2a] rounded-xl text-[#f4efe6]'
          : 'rounded-2xl bg-slate-950/85 text-slate-100'
      }`}
      style={!isAtari ? { borderColor: modernDesign.cabinetBorder } : undefined}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <MessageSquare className="w-5 h-5 text-amber-400 shrink-0" />
          <h3 className="text-sm sm:text-base font-black tracking-wide truncate">
            Комментарии к игре: {gameTitle}
          </h3>
          <span className="px-2 py-0.5 rounded-md bg-white/10 text-xs font-mono text-amber-300">
            {comments.length}
          </span>
        </div>

        {isBoss && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-500/20 border border-rose-400/50 text-amber-200 text-xs font-extrabold">
            <Crown className="w-3.5 h-3.5 text-amber-300" />
            Режим Босса И-И-горя (ответы открыты)
          </span>
        )}
      </div>

      {/* Composer / Auth Gate + Atari 3D Human Verification */}
      {!user ? (
        <div className="rounded-xl border border-white/10 bg-black/35 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="text-xs sm:text-sm font-bold text-slate-100">
              Хотите оставить отзыв или написать Боссу И-И-горю?
            </div>
            <p className="text-xs text-slate-400">
              Войдите через Google и пройдите псевдо-3D Atari проверку личности.
            </p>
          </div>
          <button
            type="button"
            onClick={onRequestSignIn}
            className="px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#14100b] text-xs font-extrabold flex items-center gap-2 shrink-0 cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            Войти через Google
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {!isBoss && (
            <AtariCaptcha3D
              theme={theme}
              verified={captchaVerified}
              onVerified={onCaptchaVerified}
            />
          )}

          {isBoss && (
            <div className="flex items-center gap-2 text-xs text-emerald-300 bg-emerald-950/30 border border-emerald-500/35 rounded-lg px-3 py-2">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Вы авторизованы как Босс И-И-горь — можно писать и отвечать на любые комментарии игроков.</span>
            </div>
          )}

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-2">
            <div className="flex items-start gap-2.5">
              <div className="pt-1 shrink-0">
                <PlayerAvatar avatar={playerAvatar} callsign={callsign} size="sm" />
              </div>
              <div className="flex-1 space-y-2">
                <textarea
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  maxLength={600}
                  rows={2}
                  disabled={!captchaVerified && !isBoss}
                  placeholder={
                    captchaVerified || isBoss
                      ? isBoss
                        ? 'Напишите сообщение игрокам от имени Босса И-И-горя...'
                        : 'Поделитесь впечатлением, рекордом или идеей для Босса И-И-горя...'
                      : 'Сначала поверните 3D-модель выше и нажмите «Я не бот»...'
                  }
                  className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400/70 disabled:opacity-50 resize-y"
                />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono text-slate-400">
                    {draft.length}/600
                  </span>
                  <button
                    type="submit"
                    disabled={submitting || (!captchaVerified && !isBoss) || draft.trim().length < 2}
                    className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-45 text-[#14100b] text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {submitting ? 'Отправка...' : 'Отправить'}
                  </button>
                </div>
              </div>
            </div>
          </form>
        </div>
      )}

      {errorMsg && (
        <div className="text-xs font-semibold text-rose-300 bg-rose-950/50 border border-rose-500/40 rounded-lg px-3 py-2">
          {errorMsg}
        </div>
      )}

      {/* Comments List */}
      {comments.length === 0 ? (
        <div className="text-center py-6 text-xs text-slate-400 border border-dashed border-white/10 rounded-xl">
          Пока нет комментариев к этой игре. Станьте первым!
        </div>
      ) : (
        <div className="space-y-3">
          {comments.map((c) => {
            const canDelete = Boolean(user && (isBoss || user.uid === c.authorUid));
            const isReplyingThis = replyingId === c.commentId;
            return (
              <div
                key={c.commentId}
                className={`rounded-xl border p-3 sm:p-3.5 space-y-2.5 ${
                  c.authorIsBoss
                    ? 'bg-rose-950/30 border-rose-400/45'
                    : 'bg-black/35 border-white/10'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <PlayerAvatar avatar={c.authorAvatar} callsign={c.authorName} size="sm" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs sm:text-sm font-bold text-slate-100 truncate">
                          {c.authorName}
                        </span>
                        {c.authorIsBoss && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-200 text-[10px] font-black">
                            <Crown className="w-3 h-3" />
                            БОСС И-И-ГОРЬ
                          </span>
                        )}
                        <span className="text-[10px] font-mono text-slate-400">
                          {formatCommentTime(c.createdAt)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {isBoss && (
                      <button
                        type="button"
                        onClick={() => {
                          if (isReplyingThis) {
                            setReplyingId(null);
                            setReplyDraft('');
                          } else {
                            setReplyingId(c.commentId);
                            setReplyDraft(c.bossReplyText || '');
                          }
                        }}
                        className="px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/45 text-amber-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Reply className="w-3 h-3" />
                        {c.bossReplyText ? 'Изменить ответ' : 'Ответить как И-И-горь'}
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => void handleDelete(c.commentId)}
                        className="p-1.5 rounded-lg bg-white/5 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 cursor-pointer"
                        title="Удалить комментарий"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-slate-200 whitespace-pre-wrap break-words leading-relaxed">
                  {c.text}
                </p>

                {/* Official Boss I-I-Gor Reply Display */}
                {c.bossReplyText && !isReplyingThis && (
                  <div className="ml-3 sm:ml-6 rounded-xl border border-amber-400/45 bg-gradient-to-r from-rose-950/60 via-amber-950/40 to-black/50 p-3 space-y-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-black text-amber-300">
                      <Crown className="w-3.5 h-3.5 text-amber-400" />
                      <span>Ответ Босса {c.bossReplyAuthor || 'И-И-ГОРЬ'}</span>
                      {c.bossReplyAt && (
                        <span className="font-mono font-normal text-amber-200/70">
                          · {formatCommentTime(c.bossReplyAt)}
                        </span>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm text-amber-50 whitespace-pre-wrap break-words leading-relaxed">
                      {c.bossReplyText}
                    </p>
                  </div>
                )}

                {/* Inline Boss I-I-Gor Reply Form */}
                {isBoss && isReplyingThis && (
                  <div className="ml-3 sm:ml-6 rounded-xl border border-amber-400/50 bg-black/55 p-3 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                      <Crown className="w-3.5 h-3.5" />
                      <span>Официальный ответ от Босса И-И-горя:</span>
                    </div>
                    <textarea
                      value={replyDraft}
                      onChange={(e) => setReplyDraft(e.target.value)}
                      maxLength={600}
                      rows={2}
                      placeholder="Напишите ответ игроку..."
                      className="w-full rounded-lg border border-amber-400/35 bg-black/60 px-3 py-2 text-xs sm:text-sm text-amber-50 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setReplyingId(null);
                          setReplyDraft('');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-slate-300 cursor-pointer"
                      >
                        Отмена
                      </button>
                      <button
                        type="button"
                        disabled={replySaving || replyDraft.trim().length < 1}
                        onClick={() => void handleSaveBossReply(c.commentId)}
                        className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-45 text-[#14100b] text-xs font-extrabold cursor-pointer"
                      >
                        {replySaving ? 'Сохраняю...' : 'Опубликовать ответ'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
