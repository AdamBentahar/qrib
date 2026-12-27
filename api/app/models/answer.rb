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

  def self.round_distance(metres)
    [ (metres / DISTANCE_PRECISION_M).ceil, 1 ].max * DISTANCE_PRECISION_M
  end

  def content=(value)
    super(value.to_s.strip)
  end
end
