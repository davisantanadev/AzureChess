import { describe, expect, it } from 'vitest';
import {
  DEFAULT_START_FEN,
  applyChessMove,
  getLegalMovesFromSquare,
  inspectSquareDefense,
  isSquare,
  loadChessPosition,
} from '@/core';
import type { AudioSfxPort, ChessSoundEvent } from '@/core/ports/audio-port';
import type { BoardPositionState, LegalDestination } from '@/core/chess/types';

describe('src/core/chess — domínio puro de xadrez (Regras FIDE)', () => {
  describe('1. Carregamento de posição e validação de FEN', () => {
    it('carrega DEFAULT_START_FEN com estado inicial válido', () => {
      expect(DEFAULT_START_FEN).toBe('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');

      const result = loadChessPosition(DEFAULT_START_FEN);
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const expectedState: BoardPositionState = {
        fen: DEFAULT_START_FEN,
        turn: 'w',
        status: 'active',
        inCheck: false,
        isGameOver: false,
        isDraw: false,
        winner: null,
        kingInCheckSquare: null,
        fullMoveNumber: 1,
      };
      expect(result.state).toEqual(expectedState);
    });

    it('rejeita FEN malformado com INVALID_FEN sem lançar exceção', () => {
      const invalid = loadChessPosition('fen-invalido');
      expect(invalid.ok).toBe(false);
      if (invalid.ok) return;

      expect(invalid.code).toBe('INVALID_FEN');
      expect(invalid.message.length).toBeGreaterThan(0);

      const empty = loadChessPosition('   ');
      expect(empty.ok).toBe(false);
      if (empty.ok) return;
      expect(empty.code).toBe('INVALID_FEN');
    });

    it('propaga INVALID_FEN em applyChessMove e retorna listas vazias nos inspetores', () => {
      const moveResult = applyChessMove('fen-invalido', 'e2e4');
      expect(moveResult.ok).toBe(false);
      if (!moveResult.ok) {
        expect(moveResult.code).toBe('INVALID_FEN');
      }

      expect(getLegalMovesFromSquare('fen-invalido', 'e2')).toEqual([]);
      expect(inspectSquareDefense('fen-invalido', 'f7')).toEqual({
        attackersWhite: [],
        attackersBlack: [],
      });
    });

    it('valida casas algébricas com isSquare', () => {
      expect(isSquare('a1')).toBe(true);
      expect(isSquare('h8')).toBe(true);
      expect(isSquare('e4')).toBe(true);
      expect(isSquare('a9')).toBe(false);
      expect(isSquare('i1')).toBe(false);
      expect(isSquare('E2')).toBe(false);
      expect(isSquare('')).toBe(false);
    });
  });

  describe('2. Execução de lances, flags FIDE e classificação sonora', () => {
    it('executa lance simples e2e4 com som move', () => {
      const result = applyChessMove(DEFAULT_START_FEN, 'e2e4');
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(result.previousFen).toBe(DEFAULT_START_FEN);
      expect(result.from).toBe('e2');
      expect(result.to).toBe('e4');
      expect(result.uci).toBe('e2e4');
      expect(result.san).toBe('e4');
      expect(result.piece).toBe('p');
      expect(result.color).toBe('w');
      expect(result.captured).toBeUndefined();
      expect(result.promotion).toBeUndefined();
      expect(result.isCapture).toBe(false);
      expect(result.isEnPassant).toBe(false);
      expect(result.isCastling).toBe(false);
      expect(result.sound).toBe('move');
      expect(result.state.turn).toBe('b');
      expect(result.state.status).toBe('active');
    });

    it('executa captura exd5 em SAN com som capture', () => {
      const fen = 'rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 2';
      const result = applyChessMove(fen, 'exd5');
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(result.uci).toBe('e4d5');
      expect(result.san).toBe('exd5');
      expect(result.captured).toBe('p');
      expect(result.isCapture).toBe(true);
      expect(result.isEnPassant).toBe(false);
      expect(result.sound).toBe('capture');
    });

    it('executa roque curto e1g1 com som castle', () => {
      const fen = 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4';
      const result = applyChessMove(fen, 'e1g1');
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(result.uci).toBe('e1g1');
      expect(result.san).toBe('O-O');
      expect(result.isCastling).toBe(true);
      expect(result.isCapture).toBe(false);
      expect(result.sound).toBe('castle');
    });

    it('executa roque longo e1c1 com som castle', () => {
      const fen = 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1';
      const result = applyChessMove(fen, { from: 'e1', to: 'c1' });
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(result.uci).toBe('e1c1');
      expect(result.san).toBe('O-O-O');
      expect(result.isCastling).toBe(true);
      expect(result.sound).toBe('castle');
    });

    it('executa captura en passant e5d6 com isEnPassant e isCapture verdadeiros e som capture', () => {
      const fen = 'rnbqkbnr/ppp1pppp/8/3pP3/8/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 3';
      const result = applyChessMove(fen, 'e5d6');
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(result.uci).toBe('e5d6');
      expect(result.san).toBe('exd6');
      expect(result.captured).toBe('p');
      expect(result.isEnPassant).toBe(true);
      expect(result.isCapture).toBe(true);
      expect(result.sound).toBe('capture');
    });

    it('rejeita lance ilegal e promoção espúria em lance comum com ILLEGAL_MOVE', () => {
      const illegal = applyChessMove(DEFAULT_START_FEN, { from: 'e2', to: 'e5' });
      expect(illegal.ok).toBe(false);
      if (!illegal.ok) {
        expect(illegal.code).toBe('ILLEGAL_MOVE');
      }

      const bogusPromotionObj = applyChessMove(DEFAULT_START_FEN, {
        from: 'e2',
        to: 'e4',
        promotion: 'q',
      });
      expect(bogusPromotionObj.ok).toBe(false);
      if (!bogusPromotionObj.ok) {
        expect(bogusPromotionObj.code).toBe('ILLEGAL_MOVE');
      }

      const bogusPromotionUci = applyChessMove(DEFAULT_START_FEN, 'e2e4q');
      expect(bogusPromotionUci.ok).toBe(false);
      if (!bogusPromotionUci.ok) {
        expect(bogusPromotionUci.code).toBe('ILLEGAL_MOVE');
      }

      const malformedSan = applyChessMove(DEFAULT_START_FEN, 'garbage-e2e4');
      expect(malformedSan.ok).toBe(false);
      if (!malformedSan.ok) {
        expect(malformedSan.code).toBe('ILLEGAL_MOVE');
      }
    });

    it('retorna destinos legais para peça da vez em getLegalMovesFromSquare', () => {
      const moves = getLegalMovesFromSquare(DEFAULT_START_FEN, 'e2');
      expect(moves).toHaveLength(2);
      expect(moves.map((m) => m.to)).toEqual(['e3', 'e4']);
      expect(moves.every((m) => !m.isCapture && !m.isPromotion)).toBe(true);
    });
  });

  describe('3. Promoção obrigatória, subpromoção e deduplicação de destinos', () => {
    const promotionFen = 'k7/4P3/8/8/8/8/8/4K3 w - - 0 1';

    it('deduplica destino de promoção em getLegalMovesFromSquare mantendo isPromotion=true', () => {
      const destinations: LegalDestination[] = getLegalMovesFromSquare(promotionFen, 'e7');
      expect(destinations).toHaveLength(1);
      expect(destinations[0]).toMatchObject({
        from: 'e7',
        to: 'e8',
        isPromotion: true,
        isCapture: false,
      });
    });

    it('retorna REQUIRES_PROMOTION ao omitir promotion em objeto ou UCI de 4 caracteres', () => {
      const objResult = applyChessMove(promotionFen, { from: 'e7', to: 'e8' });
      expect(objResult).toMatchObject({
        ok: false,
        code: 'REQUIRES_PROMOTION',
        from: 'e7',
        to: 'e8',
      });

      const uciResult = applyChessMove(promotionFen, 'e7e8');
      expect(uciResult).toMatchObject({
        ok: false,
        code: 'REQUIRES_PROMOTION',
        from: 'e7',
        to: 'e8',
      });
    });

    it('aplica subpromoção a Cavalo (e7e8n) com som promote e promove a Dama com prioridade check', () => {
      const knightObj = applyChessMove(promotionFen, {
        from: 'e7',
        to: 'e8',
        promotion: 'n',
      });
      expect(knightObj.ok).toBe(true);
      if (!knightObj.ok) return;
      expect(knightObj.uci).toBe('e7e8n');
      expect(knightObj.promotion).toBe('n');
      expect(knightObj.sound).toBe('promote');
      expect(knightObj.state.inCheck).toBe(false);

      const knightUci = applyChessMove(promotionFen, 'e7e8n');
      expect(knightUci.ok).toBe(true);
      if (!knightUci.ok) return;
      expect(knightUci.uci).toBe('e7e8n');
      expect(knightUci.sound).toBe('promote');

      const queenCheck = applyChessMove(promotionFen, {
        from: 'e7',
        to: 'e8',
        promotion: 'q',
      });
      expect(queenCheck.ok).toBe(true);
      if (!queenCheck.ok) return;
      expect(queenCheck.uci).toBe('e7e8q');
      expect(queenCheck.promotion).toBe('q');
      expect(queenCheck.state.inCheck).toBe(true);
      expect(queenCheck.state.status).toBe('check');
      expect(queenCheck.state.kingInCheckSquare).toBe('a8');
      expect(queenCheck.sound).toBe('check');
    });

    it('prioriza som promote sobre capture em promoção com captura sem xeque e rejeita peça inválida', () => {
      const capturePromoFen = '3r4/4P2k/8/8/8/8/8/4K3 w - - 0 1';
      const destinations = getLegalMovesFromSquare(capturePromoFen, 'e7');
      expect(destinations).toHaveLength(2);
      expect(destinations).toEqual([
        expect.objectContaining({
          from: 'e7',
          to: 'e8',
          uci: 'e7e8q',
          isCapture: false,
          isPromotion: true,
        }),
        expect.objectContaining({
          from: 'e7',
          to: 'd8',
          uci: 'e7d8q',
          isCapture: true,
          isPromotion: true,
        }),
      ]);

      const capturePromote = applyChessMove(capturePromoFen, 'e7d8q');
      expect(capturePromote.ok).toBe(true);
      if (capturePromote.ok) {
        expect(capturePromote.isCapture).toBe(true);
        expect(capturePromote.captured).toBe('r');
        expect(capturePromote.promotion).toBe('q');
        expect(capturePromote.sound).toBe('promote');
      }

      const invalidPromoPiece = applyChessMove(capturePromoFen, 'e7e8k');
      expect(invalidPromoPiece.ok).toBe(false);
      if (!invalidPromoPiece.ok) {
        expect(invalidPromoPiece.code).toBe('ILLEGAL_MOVE');
      }
    });
  });

  describe('4. Xeque e Xeque-mate em f7 (Pastor)', () => {
    it('detecta xeque-mate em f7 com winner=w, kingInCheckSquare=e8 e som check', () => {
      const scholarsPreMateFen =
        'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4';
      const result = applyChessMove(scholarsPreMateFen, 'h5f7');
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(result.uci).toBe('h5f7');
      expect(result.san).toBe('Qxf7#');
      expect(result.isCapture).toBe(true);
      expect(result.sound).toBe('check');
      expect(result.state).toMatchObject({
        turn: 'b',
        status: 'checkmate',
        inCheck: true,
        isGameOver: true,
        isDraw: false,
        winner: 'w',
        kingInCheckSquare: 'e8',
      });
    });

    it('detecta xeque simples e identifica casa do rei em xeque', () => {
      const fen = '4k3/8/8/8/8/8/R7/4K3 w - - 0 1';
      const result = applyChessMove(fen, 'a2e2');
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(result.sound).toBe('check');
      expect(result.state.status).toBe('check');
      expect(result.state.inCheck).toBe(true);
      expect(result.state.isGameOver).toBe(false);
      expect(result.state.winner).toBeNull();
      expect(result.state.kingInCheckSquare).toBe('e8');
    });
  });

  describe('5. Condições de empate FIDE', () => {
    it('detecta empate por afogamento (stalemate)', () => {
      const stalemateFen = '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1';
      const result = loadChessPosition(stalemateFen);
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(result.state).toMatchObject({
        turn: 'b',
        status: 'stalemate',
        inCheck: false,
        isGameOver: true,
        isDraw: true,
        winner: null,
        kingInCheckSquare: null,
      });
      expect(getLegalMovesFromSquare(stalemateFen, 'h8')).toEqual([]);
    });

    it('detecta empate por material insuficiente e regra dos 50 lances', () => {
      const insufficientFen = '8/8/8/8/4k3/8/8/4K3 w - - 0 1';
      const insufficient = loadChessPosition(insufficientFen);
      expect(insufficient.ok).toBe(true);
      if (insufficient.ok) {
        expect(insufficient.state.status).toBe('insufficient-material');
        expect(insufficient.state.isDraw).toBe(true);
        expect(insufficient.state.isGameOver).toBe(true);
      }

      const fiftyMoveFen = '4k3/8/8/8/8/8/4R3/4K3 w - - 100 60';
      const fifty = loadChessPosition(fiftyMoveFen);
      expect(fifty.ok).toBe(true);
      if (fifty.ok) {
        expect(fifty.state.status).toBe('fifty-move-rule');
        expect(fifty.state.isDraw).toBe(true);
        expect(fifty.state.isGameOver).toBe(true);
      }
    });
  });

  describe('6. Inspeção tática de atacantes e defensores (inspectSquareDefense)', () => {
    it('lista atacantes brancos [c4, h5] e defensores pretos em f7', () => {
      const scholarsPreMateFen =
        'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4';
      const defense = inspectSquareDefense(scholarsPreMateFen, 'f7');
      expect(defense.attackersWhite).toEqual(['c4', 'h5']);
      expect(defense.attackersBlack).toEqual(['e8']);
    });

    it('mantém contrato AudioSfxPort e ChessSoundEvent tipados no core', () => {
      const events: ChessSoundEvent[] = [];
      let enabled = true;
      const stubPort: AudioSfxPort = {
        play(event) {
          events.push(event);
        },
        setEnabled(next) {
          enabled = next;
        },
        isEnabled() {
          return enabled;
        },
      };
      stubPort.play('move');
      stubPort.setEnabled(false);
      expect(events).toEqual(['move']);
      expect(stubPort.isEnabled()).toBe(false);
    });
  });
});
