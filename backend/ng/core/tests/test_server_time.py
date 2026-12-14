
def test_server_time(client):
    response = client.get("/server_time")
    assert response.status_code == 200
    assert "server_time" in response.json
