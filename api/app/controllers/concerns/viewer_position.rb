# Reads where the user says they are from the `latitude` and `longitude` parameters.
module ViewerPosition
  extend ActiveSupport::Concern

  private

  def viewer_position
    @viewer_position ||= GeoPoint.build(latitude: params[:latitude], longitude: params[:longitude])
  end

  def require_viewer_position
    return if viewer_position

    render_error status: :unprocessable_content,
                 code: "location_required",
                 message: "Send a valid latitude and longitude."
  end
end
