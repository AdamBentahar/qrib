# The questions a user liked, most recently liked first.
#
# Pages continue from the last like of the previous one instead of a page number: people remove
# favorites while they read the list, and numbered pages would then skip some.
class FavoriteQuestions
  def initialize(user:)
    @user = user
  end

  def page(before:, per_page:)
    likes = Like.where(user_id: @user.id).order_by(id: :desc).limit(per_page + 1)
    likes = likes.where(:id.lt => BSON::ObjectId.from_string(before)) if BSON::ObjectId.legal?(before)
    likes = likes.to_a
    shown = likes.first(per_page)

    Page.new(
      records: Question.in_order_of_ids(shown.map(&:question_id)),
      following: (shown.last.id.to_s if likes.size > per_page)
    )
  end
end
