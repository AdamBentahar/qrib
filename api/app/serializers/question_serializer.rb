# A question as seen by one viewer: how far it is and whether they can answer.
class QuestionSerializer
  def initialize(question, viewer:, position:)
    @question = question
    @viewer = viewer
    @position = position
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
