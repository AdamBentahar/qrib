require "rails_helper"

RSpec.describe "Settings" do
  it "tells visitors how the server is configured" do
    get "/api/v1/settings"

    expect(response).to have_http_status(:ok)
    expect(json["settings"]).to eq("answer_radius_km" => 10.0, "google_maps_api_key" => nil)
  end
end
