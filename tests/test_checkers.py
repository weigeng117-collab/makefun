import importlib.util
import os
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAIN_PATH = os.path.join(ROOT, "tiny-checkers", "main.py")
LICENSE_PATH = os.path.join(ROOT, "tiny-checkers", "LICENSE")

_spec = importlib.util.spec_from_file_location("tiny_checkers_main", MAIN_PATH)
engine = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(engine)


def board_from(pieces):
    b = [0] * 32
    for name, v in pieces.items():
        c = ord(name[0]) - 97
        r = int(name[1]) - 1
        b[engine.idx(c, r)] = v
    return b


class SizeConstraints(unittest.TestCase):
    def test_main_under_4096_bytes(self):
        self.assertLessEqual(os.path.getsize(MAIN_PATH), 4096)

    def test_no_file_over_4096_bytes(self):
        for fn in (MAIN_PATH, LICENSE_PATH):
            self.assertLessEqual(os.path.getsize(fn), 4096)

    def test_total_under_8192_bytes(self):
        total = os.path.getsize(MAIN_PATH) + os.path.getsize(LICENSE_PATH)
        self.assertLessEqual(total, 8192)

    def test_license_is_mit(self):
        with open(LICENSE_PATH) as f:
            text = f.read()
        self.assertIn("MIT License", text)


class SquareNotation(unittest.TestCase):
    def test_name_roundtrip(self):
        for i in range(32):
            c, r = engine.SQ[i]
            self.assertEqual(engine.idx(c, r), i)

    def test_matches_issue_examples(self):
        # The issue itself gives "c3d4" (simple move) and "a3c5e7"
        # (double jump) as example move strings; verify our square
        # naming/indexing agrees with both.
        c3 = engine.idx(2, 2)
        d4 = engine.idx(3, 3)
        self.assertEqual(engine.mv_str([c3, d4]), "c3d4")
        self.assertEqual(engine.str_mv("c3d4"), [c3, d4])

        a3 = engine.idx(0, 2)
        c5 = engine.idx(2, 4)
        e7 = engine.idx(4, 6)
        self.assertEqual(engine.mv_str([a3, c5, e7]), "a3c5e7")
        self.assertEqual(engine.str_mv("a3c5e7"), [a3, c5, e7])


class InitialPosition(unittest.TestCase):
    def test_piece_counts(self):
        b = engine.init_board()
        self.assertEqual(sum(1 for v in b if v == 1), 12)
        self.assertEqual(sum(1 for v in b if v == -1), 12)
        self.assertEqual(sum(1 for v in b if v == 0), 8)

    def test_opening_move_count_is_seven(self):
        # Standard checkers fact: the side to move has exactly 7 legal
        # opening moves from the starting position.
        b = engine.init_board()
        moves = engine.legal_moves(b, 1)
        self.assertEqual(len(moves), 7)
        moves2 = engine.legal_moves(b, -1)
        self.assertEqual(len(moves2), 7)


class CaptureRules(unittest.TestCase):
    def test_capture_is_compulsory(self):
        # Player 1 man on c3 can capture a lone enemy man on d4 by
        # landing on e5; player 1 also has an unrelated simple move
        # available (g3->f4/h4). Only the capture should be legal.
        b = board_from({"c3": 1, "d4": -1, "g3": 1})
        moves = engine.legal_moves(b, 1)
        self.assertEqual(len(moves), 1)
        path, _ = moves[0]
        self.assertEqual(engine.mv_str(path), "c3e5")

    def test_multi_jump_path(self):
        # c3 jumps d4 landing e5, then jumps f6 landing g7.
        b = board_from({"c3": 1, "d4": -1, "f6": -1})
        moves = engine.legal_moves(b, 1)
        self.assertEqual(len(moves), 1)
        path, final = moves[0]
        self.assertEqual(engine.mv_str(path), "c3e5g7")
        # both enemy men captured
        self.assertEqual(final[engine.idx(3, 3)], 0)
        self.assertEqual(final[engine.idx(5, 5)], 0)
        self.assertEqual(final[engine.idx(6, 6)], 1)

    def test_man_can_capture_backward(self):
        # Player 1 man moves "forward" with increasing row, but may
        # still jump backward (decreasing row) to capture.
        b = board_from({"c3": 1, "b2": -1})
        moves = engine.legal_moves(b, 1)
        self.assertEqual(len(moves), 1)
        path, _ = moves[0]
        self.assertEqual(engine.mv_str(path), "c3a1")

    def test_promotion_ends_the_jump(self):
        # Man on b6 jumps a man on c7, landing on d8 (the back rank)
        # and promoting. From d8 a king could otherwise jump e7 to
        # land on f6, but promotion must end the sequence immediately,
        # so e7 is left uncaptured.
        b = board_from({"b6": 1, "c7": -1, "e7": -1})
        moves = engine.legal_moves(b, 1)
        self.assertEqual(len(moves), 1)
        path, final = moves[0]
        self.assertEqual(engine.mv_str(path), "b6d8")
        self.assertEqual(final[engine.idx(2, 6)], 0)  # c7 captured
        self.assertEqual(final[engine.idx(3, 7)], 2)  # promoted to king on d8
        # e7 was NOT captured, since the jump stopped at promotion
        self.assertEqual(final[engine.idx(4, 6)], -1)

    def test_king_can_capture_either_direction(self):
        b = board_from({"c3": 2, "b4": -1, "d2": -1})
        moves = engine.legal_moves(b, 1)
        paths = sorted(engine.mv_str(p) for p, _ in moves)
        self.assertEqual(paths, ["c3a5", "c3e1"])


class NoLegalMoves(unittest.TestCase):
    def test_blocked_player_loses(self):
        # A single man in the corner with no simple move and nothing
        # to capture has zero legal moves (i.e. loses the game).
        b = board_from({"a1": 1, "b2": -1, "c3": -1})
        # a1's only diagonal neighbour is b2 (occupied by enemy); a
        # capture over b2 would land on c3, which is also occupied,
        # so no capture is available and no simple move exists either.
        self.assertEqual(engine.legal_moves(b, 1), [])


class SearchSanity(unittest.TestCase):
    def test_search_returns_legal_move(self):
        b = engine.init_board()
        legal = {engine.mv_str(p) for p, _ in engine.legal_moves(b, 1)}
        path = engine.search(b, 1, 300)
        self.assertIsNotNone(path)
        self.assertIn(engine.mv_str(path), legal)

    def test_search_is_deterministic(self):
        b = engine.init_board()
        p1 = engine.search(b, 1, 300)
        p2 = engine.search(b, 1, 300)
        self.assertEqual(p1, p2)

    def test_search_returns_none_with_no_moves(self):
        b = board_from({"a1": 1, "b2": -1, "c3": -1})
        self.assertIsNone(engine.search(b, 1, 300))


if __name__ == "__main__":
    unittest.main()
