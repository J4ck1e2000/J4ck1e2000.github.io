require 'csv'
require 'json'
require 'open3'
require 'yaml'

login = YAML.safe_load(File.read('_config.yml')).fetch('author').fetch('github')
query = <<~GRAPHQL
  query($login: String!, $endCursor: String) {
    user(login: $login) {
      pullRequests(first: 100, after: $endCursor, orderBy: {field: CREATED_AT, direction: ASC}) {
        pageInfo { hasNextPage endCursor }
        nodes {
          repository { nameWithOwner visibility }
          number title state isDraft createdAt mergedAt closedAt
        }
      }
    }
  }
GRAPHQL

output, status = Open3.capture2('gh', 'api', 'graphql', '--paginate', '--slurp',
                               '-f', "login=#{login}", '-f', "query=#{query}")
abort 'Could not retrieve pull requests' unless status.success?

rows = []
JSON.parse(output).each do |page|
  requests = page.fetch('data').fetch('user').fetch('pullRequests')
  requests.fetch('nodes').each do |pr|
    repo = pr.fetch('repository')
    next unless repo.fetch('visibility') == 'PUBLIC'

    state = pr.fetch('state').downcase
    state = 'draft' if state == 'open' && pr.fetch('isDraft')
    created = pr.fetch('createdAt')
    date = pr['mergedAt'] || pr['closedAt'] || created
    rows << [repo.fetch('nameWithOwner'), pr.fetch('number'), pr.fetch('title'), state, date, created]
  end
end
abort 'No public pull requests returned; keeping the previous timeline' if rows.empty?

rows.sort_by! { |repo, number, _, _, _, created| [created, number, repo] }
CSV.open('_data/pull_requests.csv', 'w') do |csv|
  csv << %w[repo number title state date created]
  rows.reverse_each { |row| csv << row }
end
puts "Synced #{rows.size} public pull requests for #{login}"
