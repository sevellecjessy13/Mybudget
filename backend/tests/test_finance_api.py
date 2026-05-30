"""Backend tests for personal finance tracker API (refactored major rewrite)."""
import os
import pytest
import requests
from pathlib import Path
from dotenv import load_dotenv

# Load frontend env for the public URL (REACT_APP_BACKEND_URL)
load_dotenv(Path(__file__).resolve().parents[2] / "frontend" / ".env")

BASE_URL = os.environ['REACT_APP_BACKEND_URL'].rstrip('/')
API = f"{BASE_URL}/api"

MONTH = 11
YEAR = 2099  # far-future to avoid colliding with real data


@pytest.fixture(scope="module")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    # Pre-cleanup: remove any leftover test data
    for e in s.get(f"{API}/expenses/{MONTH}/{YEAR}").json() or []:
        s.delete(f"{API}/expenses/{e['id']}")
    for i in s.get(f"{API}/incomes/{MONTH}/{YEAR}").json() or []:
        s.delete(f"{API}/incomes/{i['id']}")
    yield s
    # Teardown
    try:
        for e in s.get(f"{API}/expenses/{MONTH}/{YEAR}").json() or []:
            s.delete(f"{API}/expenses/{e['id']}")
        for i in s.get(f"{API}/incomes/{MONTH}/{YEAR}").json() or []:
            s.delete(f"{API}/incomes/{i['id']}")
    except Exception:
        pass


# --- Profiles ---
class TestProfiles:
    def test_get_default_profiles(self, session):
        r = session.get(f"{API}/profiles")
        assert r.status_code == 200
        data = r.json()
        names = {p["name"] for p in data}
        assert {"Standard", "Fêtard", "Rat", "Personnalisé"}.issubset(names)
        std = next(p for p in data if p["name"] == "Standard")
        assert std["needs_percent"] == 50 and std["wants_percent"] == 30 and std["savings_percent"] == 20
        fet = next(p for p in data if p["name"] == "Fêtard")
        assert fet["needs_percent"] == 50 and fet["wants_percent"] == 40 and fet["savings_percent"] == 10
        rat = next(p for p in data if p["name"] == "Rat")
        assert rat["needs_percent"] == 50 and rat["wants_percent"] == 15 and rat["savings_percent"] == 35
        perso = next(p for p in data if p["name"] == "Personnalisé")
        assert perso["is_custom"] is True

    def test_update_custom_profile_valid(self, session):
        r = session.put(f"{API}/profiles/personnalise", json={"savings_percent": 30})
        assert r.status_code == 200
        d = r.json()
        assert d["needs_percent"] == 50
        assert d["savings_percent"] == 30
        assert d["wants_percent"] == 20  # 100 - 50 - 30
        # GET verify persisted
        profiles = session.get(f"{API}/profiles").json()
        perso = next(p for p in profiles if p["name"] == "Personnalisé")
        assert perso["savings_percent"] == 30 and perso["wants_percent"] == 20

    def test_update_custom_profile_boundary_zero(self, session):
        r = session.put(f"{API}/profiles/personnalise", json={"savings_percent": 0})
        assert r.status_code == 200
        d = r.json()
        assert d["savings_percent"] == 0 and d["wants_percent"] == 50

    def test_update_custom_profile_boundary_max(self, session):
        r = session.put(f"{API}/profiles/personnalise", json={"savings_percent": 45})
        assert r.status_code == 200
        assert r.json()["savings_percent"] == 45

    def test_update_custom_profile_invalid_too_high(self, session):
        r = session.put(f"{API}/profiles/personnalise", json={"savings_percent": 46})
        assert r.status_code == 400

    def test_update_custom_profile_invalid_negative(self, session):
        r = session.put(f"{API}/profiles/personnalise", json={"savings_percent": -1})
        assert r.status_code == 400


# --- Categories ---
class TestCategories:
    def test_get_default_categories(self, session):
        r = session.get(f"{API}/categories")
        assert r.status_code == 200
        names = {c["name"] for c in r.json()}
        assert {"Loyer", "Assurance", "Courses", "Abonnements"}.issubset(names)

    def test_create_and_delete_category(self, session):
        r = session.post(f"{API}/categories", json={"name": "TEST_Transport", "type": "need"})
        assert r.status_code == 200
        cat = r.json()
        assert cat["name"] == "TEST_Transport"
        assert "id" in cat
        # GET verify
        r2 = session.get(f"{API}/categories")
        assert any(c["id"] == cat["id"] for c in r2.json())
        # Delete
        rd = session.delete(f"{API}/categories/{cat['id']}")
        assert rd.status_code == 200
        # Verify gone
        r3 = session.get(f"{API}/categories")
        assert not any(c["id"] == cat["id"] for c in r3.json())

    def test_cannot_delete_default_category(self, session):
        r = session.delete(f"{API}/categories/loyer")
        assert r.status_code == 400

    def test_delete_nonexistent_category(self, session):
        r = session.delete(f"{API}/categories/nonexistent-xyz")
        assert r.status_code == 404


# --- Incomes (multiple named) ---
class TestIncomes:
    def test_create_multiple_incomes(self, session):
        # Salaire
        r1 = session.post(f"{API}/incomes", json={
            "name": "Salaire", "amount": 2500.0, "month": MONTH, "year": YEAR
        })
        assert r1.status_code == 200
        assert r1.json()["name"] == "Salaire"
        assert r1.json()["amount"] == 2500.0
        # Freelance
        r2 = session.post(f"{API}/incomes", json={
            "name": "Freelance", "amount": 500.0, "month": MONTH, "year": YEAR
        })
        assert r2.status_code == 200
        # GET verify both persisted
        r = session.get(f"{API}/incomes/{MONTH}/{YEAR}")
        assert r.status_code == 200
        data = r.json()
        assert len(data) == 2
        names = {i["name"] for i in data}
        assert names == {"Salaire", "Freelance"}
        # Verify budget income total
        b = session.get(f"{API}/budgets/{MONTH}/{YEAR}").json()
        assert b["income"] == 3000.0

    def test_delete_income(self, session):
        incomes = session.get(f"{API}/incomes/{MONTH}/{YEAR}").json()
        freelance = next(i for i in incomes if i["name"] == "Freelance")
        r = session.delete(f"{API}/incomes/{freelance['id']}")
        assert r.status_code == 200
        # Budget should reflect lower income
        b = session.get(f"{API}/budgets/{MONTH}/{YEAR}").json()
        assert b["income"] == 2500.0

    def test_delete_nonexistent_income(self, session):
        r = session.delete(f"{API}/incomes/nonexistent-xyz")
        assert r.status_code == 404


# --- Budgets ---
class TestBudgets:
    def test_get_budget_initialization(self, session):
        # Use a fresh month/year combo
        r = session.get(f"{API}/budgets/12/{YEAR}")
        assert r.status_code == 200
        d = r.json()
        assert d["month"] == 12 and d["year"] == YEAR
        assert d["profile_name"] == "Standard"  # default

    def test_change_profile(self, session):
        r = session.put(f"{API}/budgets/profile", json={
            "profile_name": "Fêtard", "month": MONTH, "year": YEAR
        })
        assert r.status_code == 200
        d = r.json()
        assert d["profile_name"] == "Fêtard"
        assert d["wants_percent"] == 40 and d["savings_percent"] == 10
        # Reset to Standard
        session.put(f"{API}/budgets/profile", json={
            "profile_name": "Standard", "month": MONTH, "year": YEAR
        })

    def test_change_profile_unknown(self, session):
        r = session.put(f"{API}/budgets/profile", json={
            "profile_name": "NonExistent", "month": MONTH, "year": YEAR
        })
        assert r.status_code == 404

    def test_yearly_budgets_route_ordering(self, session):
        """Regression test for FastAPI route ordering bug fixed in iteration 1."""
        r = session.get(f"{API}/budgets/year/{YEAR}")
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_actual_savings_update(self, session):
        r = session.put(f"{API}/budgets/{MONTH}/{YEAR}/actual-savings", json={
            "actual_savings": 250.50
        })
        assert r.status_code == 200
        d = r.json()
        assert d["actual_savings"] == 250.50
        # GET verify persistence
        b = session.get(f"{API}/budgets/{MONTH}/{YEAR}").json()
        assert b["actual_savings"] == 250.50

    def test_total_actual_savings(self, session):
        r = session.get(f"{API}/budgets/total-actual-savings")
        assert r.status_code == 200
        assert "total_actual_savings" in r.json()
        assert isinstance(r.json()["total_actual_savings"], (int, float))


# --- Expenses with named expenses + categories ---
class TestExpenses:
    def test_create_named_expense_with_category(self, session):
        r = session.post(f"{API}/expenses", json={
            "name": "Loyer studio Paris",
            "category_id": "loyer",
            "category_name": "Loyer",
            "amount": 800.0,
            "type": "need",
            "month": MONTH,
            "year": YEAR,
        })
        assert r.status_code == 200
        exp = r.json()
        assert exp["name"] == "Loyer studio Paris"
        assert exp["category_id"] == "loyer"
        assert exp["amount"] == 800.0
        # Verify budget totals
        b = session.get(f"{API}/budgets/{MONTH}/{YEAR}").json()
        assert b["total_needs"] >= 800.0

    def test_create_loisir_without_category(self, session):
        r = session.post(f"{API}/expenses", json={
            "name": "Cinéma",
            "amount": 30.0,
            "type": "want",
            "month": MONTH,
            "year": YEAR,
        })
        assert r.status_code == 200
        exp = r.json()
        assert exp["name"] == "Cinéma"
        assert exp["category_id"] is None
        b = session.get(f"{API}/budgets/{MONTH}/{YEAR}").json()
        assert b["total_wants"] >= 30.0

    def test_delete_expense(self, session):
        exps = session.get(f"{API}/expenses/{MONTH}/{YEAR}").json()
        target = next(e for e in exps if e["name"] == "Cinéma")
        before = session.get(f"{API}/budgets/{MONTH}/{YEAR}").json()["total_wants"]
        r = session.delete(f"{API}/expenses/{target['id']}")
        assert r.status_code == 200
        after = session.get(f"{API}/budgets/{MONTH}/{YEAR}").json()["total_wants"]
        assert after == before - 30.0

    def test_needs_overage_adjusts_savings(self, session):
        # Income 2500 (from setup). Need > 50% triggers adjustment.
        # Already have 800 Loyer (32%). Add more to push needs above 50%.
        session.post(f"{API}/expenses", json={
            "name": "Gros achat",
            "category_id": "loyer", "category_name": "Loyer",
            "amount": 700.0, "type": "need",
            "month": MONTH, "year": YEAR,
        })
        b = session.get(f"{API}/budgets/{MONTH}/{YEAR}").json()
        # 1500 / 2500 = 60% needs => savings should be reduced from 20
        if b["income"] >= 2500:
            assert b["savings_percent"] < 20

    def test_delete_nonexistent_expense(self, session):
        r = session.delete(f"{API}/expenses/nonexistent-xyz")
        assert r.status_code == 404


# --- Savings Goals ---
class TestSavingsGoals:
    @pytest.fixture(autouse=True)
    def _cleanup_goals(self, session):
        yield
        # Clean up any TEST_ goals
        try:
            for g in session.get(f"{API}/savings-goals").json():
                if g["name"].startswith("TEST_"):
                    session.delete(f"{API}/savings-goals/{g['id']}")
        except Exception:
            pass

    def test_create_savings_goal(self, session):
        r = session.post(f"{API}/savings-goals", json={
            "name": "TEST_Vacances",
            "target_amount": 2000.0,
            "current_amount": 500.0,
            "deadline": "2026-08-01",
        })
        assert r.status_code == 200
        g = r.json()
        assert g["name"] == "TEST_Vacances"
        assert g["target_amount"] == 2000.0
        assert g["current_amount"] == 500.0
        assert "id" in g
        # GET verify
        listing = session.get(f"{API}/savings-goals").json()
        assert any(x["id"] == g["id"] for x in listing)

    def test_update_savings_goal(self, session):
        r = session.post(f"{API}/savings-goals", json={
            "name": "TEST_Voiture", "target_amount": 5000.0
        })
        gid = r.json()["id"]
        r2 = session.put(f"{API}/savings-goals/{gid}", json={"current_amount": 1000.0})
        assert r2.status_code == 200
        assert r2.json()["current_amount"] == 1000.0
        # Verify persistence
        listing = session.get(f"{API}/savings-goals").json()
        target = next(g for g in listing if g["id"] == gid)
        assert target["current_amount"] == 1000.0
        assert target["name"] == "TEST_Voiture"  # unchanged

    def test_delete_savings_goal(self, session):
        r = session.post(f"{API}/savings-goals", json={
            "name": "TEST_ToDelete", "target_amount": 100.0
        })
        gid = r.json()["id"]
        rd = session.delete(f"{API}/savings-goals/{gid}")
        assert rd.status_code == 200
        listing = session.get(f"{API}/savings-goals").json()
        assert not any(g["id"] == gid for g in listing)

    def test_update_nonexistent_goal(self, session):
        r = session.put(f"{API}/savings-goals/nonexistent-xyz", json={"current_amount": 50})
        assert r.status_code == 404

    def test_delete_nonexistent_goal(self, session):
        r = session.delete(f"{API}/savings-goals/nonexistent-xyz")
        assert r.status_code == 404
