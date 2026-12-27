# A place on Earth. Mongoid stores it as a GeoJSON point, which is what 2dsphere indexes expect.
class GeoPoint
  # The radius MongoDB uses for spherical queries, so distances agree wherever they are computed.
  EARTH_RADIUS_M = 6_378_100

  attr_reader :latitude, :longitude

  class << self
    # Returns nil when the values are not coordinates, which leaves validation to the caller.
    def build(latitude: nil, longitude: nil)
      latitude = Float(latitude, exception: false)
      longitude = Float(longitude, exception: false)
      return unless latitude&.between?(-90, 90) && longitude&.between?(-180, 180)

      new(latitude: latitude, longitude: longitude)
    end

    # Mongoid custom field type: Ruby to MongoDB...
    def mongoize(value)
      value.mongoize if value.is_a?(GeoPoint)
    end

    # ...MongoDB to Ruby...
    def demongoize(value)
      return unless value

      longitude, latitude = value["coordinates"]
      new(latitude: latitude, longitude: longitude)
    end

    # ...and Ruby to a query.
    def evolve(value)
      value.is_a?(GeoPoint) ? value.mongoize : value
    end
  end

  def initialize(latitude:, longitude:)
    @latitude = latitude
    @longitude = longitude
  end

  def mongoize
    { "type" => "Point", "coordinates" => [ longitude, latitude ] }
  end

  # Great-circle distance in metres (haversine formula).
  def distance_to(other)
    from_latitude, to_latitude = [ latitude, other.latitude ].map { |degrees| radians(degrees) }
    latitude_delta = to_latitude - from_latitude
    longitude_delta = radians(other.longitude - longitude)

    chord = Math.sin(latitude_delta / 2)**2 +
            Math.cos(from_latitude) * Math.cos(to_latitude) * Math.sin(longitude_delta / 2)**2

    2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(chord.clamp(0, 1)))
  end

  def as_json(*)
    { latitude: latitude, longitude: longitude }
  end

  def ==(other)
    other.is_a?(GeoPoint) && latitude == other.latitude && longitude == other.longitude
  end
  alias eql? ==

  def hash
    [ latitude, longitude ].hash
  end

  private

  def radians(degrees)
    degrees * Math::PI / 180
  end
end
