module Pagination
  extend ActiveSupport::Concern

  PER_PAGE = 20
  MAX_PER_PAGE = 100

  private

  def paginate(query)
    query.page(page_number, per_page: per_page)
  end

  def page_number
    params[:page].to_i.clamp(1, 10_000)
  end

  def per_page
    (params[:per_page].presence || PER_PAGE).to_i.clamp(1, MAX_PER_PAGE)
  end

  def page_meta(page)
    { page: page.number, next_page: page.next_number }
  end
end
