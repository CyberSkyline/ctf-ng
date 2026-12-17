from flask_restx import Namespace, Resource

from ...core.middleware import ( public_endpoint )
from ...core.utils import ( success_response )
from datetime import datetime

server_time_namespace = Namespace(
    "server_time",
    description = "Server time operations"
)

@server_time_namespace.route("")
class ServerTime(Resource):
    @public_endpoint()
    @server_time_namespace.doc(
        description="Get current server time",
        responses={
            200: "Success - Returns current server time",
            500: "Internal server error",
        },
    )
    def get(self, **kwargs):
        """
        Get current server time
        """
        current_time = datetime.now().isoformat() + 'Z'
        return success_response({"server_time": current_time})
