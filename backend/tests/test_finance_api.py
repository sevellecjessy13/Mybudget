"""Backend tests for personal finance tracker API."""
import os
import pytest
import requests

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://finance-mensuel.preview.emergentagent.com').rstrip('/')
API = f"{BASE_URL}/api"

MONTH = 11
YEAR = 2099  # Use a far-future month/year to avoid colliding with real data


@pytest.fixture(scope="module")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    yield s
    # Teardown: clean test budget
    try:
        # Clean expenses for test month
        r = s.get(f"{API}/expenses/{MONTH}/{YEAR}")
        if r.status_code == 200:
            for e in r.json():
                s.delete(f"{API}/expenses/{e['id']}")
    except Exception:
        pass


# --- Profiles ---
class TestProfiles:
    def test_get_default_profiles(self, session):
        r = session.get(f"{API}/profiles")
        assert r.status_code == 200
        data = r.json()
        names = {p["name"] for p in data}
        assert {"Standard", "Fêtard", "Rat"}.issubset(names)
        std = next(p for p in data if p["name"] == "Standard")
        assert std["needs_percent"] == 50 and std["wants_percent"] == 30 and std["savings_percent"] == 20

    def test_create_custom_profile(self, session):
        payload = {"name": "X", "needs_percent": 60, "wants_percent": 20, "savings_percent": 20}
        r = session.post(f"{API}/profiles", json=payload)
        assert r.status_code == 200
        d = r.json()
        assert d["name"] == "Personnalisé"
        assert d["is_custom"] is True
        # GET verify
        r2 = session.get(f"{API}/profiles")
        assert any(p["name"] == "Personnalisé" and p["needs_percent"] == 60 for p in r2.json())


# --- Categories ---
class TestCategories:
    def test_get_default_categories(self, session):
        r = session.get(f"{API}/categories")
        assert r.status_code == 200
        names = {c["name"] for c in r.json()}
        assert {"Loyer", "Assurance", "Courses", "Abonnements"}.issubset(names)

    def test_create_and_delete_category(self, session):
        r = session.post(f"{API}/categories", json={"name": "TEST_Cat", "type": "need"})
        assert r.status_code == 200
        cat = r.json()
        assert cat["name"] == "TEST_Cat"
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

    def test_delete_nonexistent_category(self, session):
        r = session.delete(f"{API}/categories/nonexistent-xyz")
        assert r.status_code == 404


# --- Budgets ---
class TestBudgets:
    def test_get_empty_budget_returns_default(self, session):
        r = session.get(f"{API}/budgets/{MONTH}/{YEAR}")
        assert r.status_code == 200
        d = r.json()
        assert d["month"] == MONTH and d["year"] == YEAR

    def test_create_budget(self, session):
        r = session.post(f"{API}/budgets", json={
            "month": MONTH, "year": YEAR, "income": 3000.0, "profile_name": "Standard"
        })
        assert r.status_code == 200
        d = r.json()
        assert d["income"] == 3000.0
        assert d["needs_percent"] == 50 and d["wants_percent"] == 30 and d["savings_percent"] == 20
        # GET verify
        r2 = session.get(f"{API}/budgets/{MONTH}/{YEAR}")
        assert r2.json()["income"] == 3000.0

    def test_update_budget_income(self, session):
        # Ensure budget exists first
        session.post(f"{API}/budgets", json={"month": MONTH, "year": YEAR, "income": 3000.0, "profile_name": "Standard"})
        r = session.put(f"{API}/budgets/{MONTH}/{YEAR}", json={"income": 4000.0})
        assert r.status_code == 200
        assert r.json()["income"] == 4000.0
        # Persist verify
        r2 = session.get(f"{API}/budgets/{MONTH}/{YEAR}")
        assert r2.json()["income"] == 4000.0

    def test_change_profile_updates_percentages(self, session):
        session.post(f"{API}/budgets", json={"month": MONTH, "year": YEAR, "income": 4000.0, "profile_name": "Standard"})
        r = session.put(f"{API}/budgets/{MONTH}/{YEAR}", json={"profile_name": "Fêtard"})
        assert r.status_code == 200
        d = r.json()
        assert d["wants_percent"] == 40 and d["savings_percent"] == 10

    def test_yearly_budgets(self, session):
        r = session.get(f"{API}/budgets/year/{YEAR}")
        assert r.status_code == 200
        assert isinstance(r.json(), list)


# --- Expenses + Budget recalculation ---
class TestExpenses:
    def test_create_expense_and_update_totals(self, session):
        # Reset budget
        session.post(f"{API}/budgets", json={"month": MONTH, "year": YEAR, "income": 4000.0, "profile_name": "Standard"})
        # Clean prior expenses
        for e in session.get(f"{API}/expenses/{MONTH}/{YEAR}").json():
            session.delete(f"{API}/expenses/{e['id']}")
        # Add expense
        r = session.post(f"{API}/expenses", json={
            "category_id": "loyer", "category_name": "Loyer", "amount": 800.0,
            "type": "need", "month": MONTH, "year": YEAR
        })
        assert r.status_code == 200
        exp = r.json()
        assert exp["amount"] == 800.0 and exp["type"] == "need"
        # Verify budget totals updated
        b = session.get(f"{API}/budgets/{MONTH}/{YEAR}").json()
        assert b["total_needs"] == 800.0
        assert b["total_savings"] == 4000.0 - 800.0

    def test_create_want_expense(self, session):
        r = session.post(f"{API}/expenses", json={
            "category_id": "loisir", "category_name": "Loisir", "amount": 200.0,
            "type": "want", "month": MONTH, "year": YEAR
        })
        assert r.status_code == 200
        b = session.get(f"{API}/budgets/{MONTH}/{YEAR}").json()
        assert b["total_wants"] == 200.0

    def test_delete_expense_updates_totals(self, session):
        # Get one need expense
        exps = session.get(f"{API}/expenses/{MONTH}/{YEAR}").json()
        need_exp = next((e for e in exps if e["type"] == "need"), None)
        assert need_exp is not None
        before = session.get(f"{API}/budgets/{MONTH}/{YEAR}").json()["total_needs"]
        r = session.delete(f"{API}/expenses/{need_exp['id']}")
        assert r.status_code == 200
        after = session.get(f"{API}/budgets/{MONTH}/{YEAR}").json()["total_needs"]
        assert after == before - need_exp["amount"]

    def test_delete_nonexistent_expense(self, session):
        r = session.delete(f"{API}/expenses/nonexistent-xyz")
        assert r.status_code == 404

    def test_needs_overage_adjusts_savings(self, session):
        # Income 1000, add 600 in needs -> 60% needs (target 50%), savings should be reduced
        session.post(f"{API}/budgets", json={"month": MONTH, "year": YEAR, "income": 1000.0, "profile_name": "Standard"})
        # Clean
        for e in session.get(f"{API}/expenses/{MONTH}/{YEAR}").json():
            session.delete(f"{API}/expenses/{e['id']}")
        session.post(f"{API}/expenses", json={
            "category_id": "loyer", "category_name": "Loyer", "amount": 600.0,
            "type": "need", "month": MONTH, "year": YEAR
        })
        # Re-trigger profile recalc
        r = session.post(f"{API}/budgets", json={"month": MONTH, "year": YEAR, "income": 1000.0, "profile_name": "Standard"})
        d = r.json()
        # Savings percent should be reduced from 20 (overage = 10%, savings -> 10)
        assert d["savings_percent"] < 20
