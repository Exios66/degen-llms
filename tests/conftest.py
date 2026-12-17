"""Shared pytest fixtures."""

from __future__ import annotations

import pytest

from mandalay_bay import guest_directory


@pytest.fixture(autouse=True)
def _isolated_guest_book():
    """Keep guest-book signatures in memory so no test writes to ~/.mandalay_bay."""
    guest_directory.configure_signatures_store(in_memory=True)
    yield
    guest_directory.configure_signatures_store()
