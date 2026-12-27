# A question as seen by one viewer: how far it is, whether they like it, whether they can answer.
class QuestionSerializer
  # Serializes many questions with a single query for the viewer's likes.
  def self.collection(questions, viewer:, position:)
    liked_ids = Like.where(user_id: viewer.id).in(question_id: questions.map(&:id)).pluck(:question_id).to_set

    questions.map do |question|
      new(question, viewer: viewer, position: position, liked: liked_ids.include?(question.id))
    end
  end

  def self.single(question, viewer:, position:)
    collection([ question ], viewer: viewer, position: position).first
  end

  def initialize(question, viewer:, position:, liked:)
    @question = question
    @viewer = viewer
    @position = position
    @liked = liked
  end

  def as_json(*)
    {
      id: @question.id.to_s,
      title: @question.title,
      content: @question.content,
      place_name: @question.place_name,
      location: @question.location.as_json,
      distance_m: distance_m,
      author: AuthorSerializer.new(@question.author).as_json,
      answers_count: @question.answers_count,
      likes_count: @question.likes_count,
      liked: @liked,
      answering: answering,
      created_at: @question.created_at.iso8601
    }
  end

  private

  def distance_m
    @question.location.distance_to(@position).round if @position
  end

  def answering
    policy = AnswerPolicy.new(user: @viewer, question: @question, position: @position)

    { allowed: policy.allowed?, reason: policy.refusal, message: policy.message }
  end
end
