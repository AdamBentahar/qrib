require "rails_helper"

RSpec.describe GeoPoint do
  describe ".build" do
    it "accepts numbers and numeric strings" do
      expect(described_class.build(latitude: "34.02", longitude: -6.82))
        .to eq(described_class.new(latitude: 34.02, longitude: -6.82))
    end

    [
      { latitude: nil, longitude: nil },
      { latitude: "", longitude: "-6.8" },
      { latitude: "north", longitude: "west" },
      { latitude: 90.1, longitude: 0 },
      { latitude: 0, longitude: -180.1 },
      { latitude: "NaN", longitude: 0 }
    ].each do |coordinates|
      it "returns nil for #{coordinates}" do
        expect(described_class.build(**coordinates)).to be_nil
      end
    end
  end

  describe "#distance_to" do
    it "measures metres along the surface of the Earth" do
      expect(Places::HASSAN_TOWER.distance_to(Places::CASA_PORT_STATION)).to be_within(1_000).of(87_000)
    end

    it "is zero for the same point" do
      expect(Places::HASSAN_TOWER.distance_to(Places::HASSAN_TOWER)).to eq(0)
    end
  end

  it "is stored as GeoJSON, longitude first" do
    expect(Places::HASSAN_TOWER.mongoize).to eq("type" => "Point", "coordinates" => [ -6.8229, 34.0241 ])
  end

  it "survives a round trip to MongoDB" do
    question = create(:question, location: Places::SALE_MEDINA)

    expect(Question.find(question.id).location).to eq(Places::SALE_MEDINA)
  end
end
