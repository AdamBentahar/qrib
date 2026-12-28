class Answer
  include Mongoid::Document
  include Mongoid::Timestamps

  DISTANCE_PRECISION_M = 500

  field :content, type: String
  # The distance its author was within, in steps of DISTANCE_PRECISION_M. Their position is never
  # stored, and finer steps would let a few answers together give it away.
  field :distance_m, type: Integer

  belongs_to :author, class_name: "User"
  belongs_to :question, counter_cache: true

  index({ question_id: 1, created_at: 1 })
  index({ author_id: 1 })

  validates :content, presence: true, length: { maximum: 2_000 }
  validates :distance_m, presence: true

  # The newest answers to each of these questions, newest first, by question id. One query for the
  # answers and one for their authors, however many questions there are.
  def self.latest_for(question_ids, count: 3)
    ids = collection.aggregate([
      { "$match" => { question_id: { "$in" => question_ids } } },
      { "$group" => { _id: "$question_id", ids: {
        "$topN" => { n: count, sortBy: { created_at: -1, _id: -1 }, output: "$_id" }
      } } }
    ]).flat_map { |group| group["ids"] }

    self.in(id: ids).includes(:author).order_by(created_at: :desc, id: :desc).group_by(&:question_id)
  end

  def self.round_distance(metres)
    [ (metres / DISTANCE_PRECISION_M).ceil, 1 ].max * DISTANCE_PRECISION_M
  end

  def content=(value)
    super(value.to_s.strip)
  end
end
