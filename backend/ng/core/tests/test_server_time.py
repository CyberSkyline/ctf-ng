import pytest
from ..utils import utc_now
from datetime import datetime, timedelta

class TestServerTimeEndpoint:
  """
  Test the public ng/server_time endpoint.
  """
  def test_public_server_time(self, client):
      response = client.get("/ng/server_time")
      # Check the response is successful
      assert response.status_code == 200
      data = response.get_json()
      assert data["success"] is True
      # Check the response contains the server_time key
      assert "server_time" in data["data"]
      assert data["data"]["server_time"] is not None
      # Check the response is a valid datetime
      assert isinstance(data["data"]["server_time"], str)
      server_time = datetime.fromisoformat(
        data["data"]["server_time"]
      )
      assert abs(server_time - utc_now()) < timedelta(minutes=1)
