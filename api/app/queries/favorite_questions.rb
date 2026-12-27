# The questions a user liked, most recently liked first.
class FavoriteQuestions
  def initialize(user:)
    @user = user
  end

  def page(number, per_page:)
    likes = Like.where(user_id: @user.id)
                .order_by(created_at: :desc, id: :desc)
                .skip((number - 1) * per_page)
                .limit(per_page + 1)
                .to_a
    ids = likes.first(per_page).map(&:question_id)

    Page.new(records: Question.in_order_of_ids(ids), number: number, more: likes.size > per_page)
  end
end
