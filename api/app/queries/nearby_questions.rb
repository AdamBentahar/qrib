# Questions around a position, closest first.
class NearbyQuestions
  def initialize(position:, radius_km: nil)
    @position = position
    @radius_km = radius_km
  end

  def page(number, per_page:)
    ids = Question.collection.aggregate([
      { "$geoNear" => geo_near },
      { "$skip" => (number - 1) * per_page },
      { "$limit" => per_page + 1 },
      { "$project" => { _id: 1 } }
    ]).pluck("_id")

    Page.new(
      records: Question.in_order_of_ids(ids.first(per_page)),
      following: (number + 1 if ids.size > per_page)
    )
  end

  private

  def geo_near
    {
      near: @position.mongoize,
      key: "location",
      distanceField: "distance",
      spherical: true
    }.tap { |options| options[:maxDistance] = @radius_km * 1_000 if @radius_km }
  end
end
