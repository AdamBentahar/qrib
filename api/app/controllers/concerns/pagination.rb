module Pagination
  extend ActiveSupport::Concern

  PER_PAGE = 20
  MAX_PER_PAGE = 100
  MAX_PAGE = 10_000

  private

  def paginate(query)
    query.page(page_number, per_page: per_page)
  end

  def page_number
    integer_param(:page, default: 1).clamp(1, MAX_PAGE)
  end

  def per_page
    integer_param(:per_page, default: PER_PAGE).clamp(1, MAX_PER_PAGE)
  end

  def integer_param(name, default:)
    Integer(params[name], exception: false) || default
  end

  def page_meta(page)
    { page: page.number, next_page: page.next_number }
  end
end
