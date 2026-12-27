class Answer
  include Mongoid::Document
  include Mongoid::Timestamps

  DISTANCE_PRECISION_M = 100

  field :content, type: String
  # How far from the question its author was, rounded. Their position itself is never stored.
  field :distance_m, type: Integer

  belongs_to :author, class_name: "User"
  belongs_to :question, counter_cache: true

  index({ question_id: 1, created_at: 1 })
  index({ author_id: 1 })

  validates :content, presence: true, length: { maximum: 2_000 }
  validates :distance_m, presence: true

  # Rounds up, so that nobody appears to be exactly at the place they answer about.
  def self.round_distance(metres)
    [ (metres / DISTANCE_PRECISION_M).ceil, 1 ].max * DISTANCE_PRECISION_M
  end

  def content=(value)
    super(value.to_s.strip)
  end
end
