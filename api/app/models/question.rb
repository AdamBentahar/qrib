class Question
  include Mongoid::Document
  include Mongoid::Timestamps

  field :title, type: String
  field :content, type: String
  field :location, type: GeoPoint
  # How people call the place ("Hassan Tower"), since coordinates mean little to a reader.
  field :place_name, type: String
  field :answers_count, type: Integer, default: 0
  field :likes_count, type: Integer, default: 0

  belongs_to :author, class_name: "User"
  has_many :answers, dependent: :delete_all
  has_many :likes, dependent: :delete_all

  index({ location: "2dsphere" })
  index({ author_id: 1 })

  validates :title, presence: true, length: { maximum: 120 }
  validates :content, presence: true, length: { maximum: 2_000 }
  validates :place_name, length: { maximum: 80 }
  validates :location, presence: { message: "must be a valid latitude and longitude" }

  # Loads questions with their authors in the order of the given ids.
  def self.in_order_of_ids(ids)
    self.in(id: ids).includes(:author).index_by(&:id).values_at(*ids).compact
  end

  def title=(value)
    super(value.to_s.squish)
  end

  def content=(value)
    super(value.to_s.strip)
  end

  def place_name=(value)
    super(value.to_s.squish.presence)
  end
end
