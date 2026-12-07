import unittest
from unittest.mock import patch

from fetch_etf_flow_data import reconcile_size


class EtfSizeReconciliationTests(unittest.TestCase):
    def test_only_exact_same_day_confirmed_values_allow_discarding_size(self):
        code, date = "159919.SZ", "20260123"
        row = {"ts_code": code, "trade_date": date, "total_share": 2903331.6676,
               "nav": 4.9101, "total_size": 15426265.7621}
        shares = [{"ts_code": code, "trade_date": date, "fd_share": row["total_share"]}]
        nav = [{"ts_code": code, "nav_date": date, "unit_nav": row["nav"]}]
        with patch("fetch_etf_flow_data.cached_api", side_effect=[shares, nav]):
            result = reconcile_size("test", row)
        self.assertEqual(result["total_share"], row["total_share"])
        self.assertEqual(result["nav"], row["nav"])
        self.assertIsNone(result["total_size"])
        self.assertIn("size_issue", result)
        self.assertEqual(row["total_size"], 15426265.7621)

        for share_rows, nav_rows in (([], nav), (shares * 2, nav),
                (shares, [{**nav[0], "nav_date": "20260122"}]),
                (shares, [{**nav[0], "unit_nav": 4.0}])):
            with self.subTest(share_rows=share_rows, nav_rows=nav_rows):
                with patch("fetch_etf_flow_data.cached_api", side_effect=[share_rows, nav_rows]):
                    with self.assertRaisesRegex(RuntimeError, "ETF share/NAV/size disagreement"):
                        reconcile_size("test", row)
